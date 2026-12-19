"""Contact / demo request service: localized SMTP mailer and Twenty CRM lead sync."""

import asyncio
from dataclasses import dataclass
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr, formatdate, make_msgid
import html
import logging
import re
import smtplib
import ssl
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException, status
import httpx

from app.core.config import settings
from app.schemas.contact import (
    ContactSubmissionRequest,
    DeploymentInterest,
    SupportedLocale,
)

logger = logging.getLogger(__name__)

_SMTP_TIMEOUT_SECONDS = 15.0
_CRM_TIMEOUT_SECONDS = 15.0

_FREE_EMAIL_DOMAINS = frozenset(
    {
        "gmail.com",
        "googlemail.com",
        "outlook.com",
        "hotmail.com",
        "live.com",
        "msn.com",
        "yahoo.com",
        "ymail.com",
        "icloud.com",
        "me.com",
        "mac.com",
        "proton.me",
        "protonmail.com",
        "pm.me",
        "aol.com",
        "zoho.com",
        "yandex.com",
        "yandex.ru",
        "mail.ru",
        "gmx.com",
        "gmx.de",
        "web.de",
        "fastmail.com",
        "hey.com",
        "tutanota.com",
        "tuta.io",
    }
)

_DOMAIN_LIKE_RE = re.compile(
    r"^(?:https?://)?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)(?:/.*)?$"
)


@dataclass(frozen=True)
class _LocaleCopy:
    lang: SupportedLocale
    direction: str
    ack_message: str
    confirmation_subject: str
    badge: str
    headline: str
    subheadline: str
    intro_template: str
    summary_heading: str
    next_steps_heading: str
    next_steps_body: str
    footer_template: str
    label_name: str
    label_email: str
    label_company: str
    label_role: str
    label_phone: str
    label_team_size: str
    label_posture: str
    label_message: str
    postures: Dict[DeploymentInterest, str]


_LOCALE_COPY: Dict[SupportedLocale, _LocaleCopy] = {
    "en": _LocaleCopy(
        lang="en",
        direction="ltr",
        ack_message=(
            "Thank you — your request has been received. "
            "Our team will respond within one business day."
        ),
        confirmation_subject="We received your Keystone demo & enterprise request",
        badge="KEYSTONE BY ASYNX",
        headline="Request Received",
        subheadline="Thank you for contacting Keystone by Asynx",
        intro_template=(
            "Hi {name}, thank you for reaching out regarding Keystone by Asynx. "
            "We have received your inquiry and our solutions engineering team "
            "will follow up within one business day."
        ),
        summary_heading="Inquiry Summary",
        next_steps_heading="What happens next",
        next_steps_body=(
            "An Asynx solutions architect will review your deployment posture and "
            "reach out to schedule a tailored walkthrough or architecture briefing."
        ),
        footer_template=(
            "Keystone by Asynx · Reply directly to this email or write to {contact_email}"
        ),
        label_name="Name",
        label_email="Email",
        label_company="Company",
        label_role="Role",
        label_phone="Phone",
        label_team_size="Team Size",
        label_posture="Deployment Posture",
        label_message="Message",
        postures={
            "sandbox": "Managed Evaluation Sandbox",
            "byok": "Bring Your Own Key (BYOK)",
            "private": "Private / Self-Hosted Deployment",
            "unsure": "Architecture Guidance Needed",
        },
    ),
    "ar": _LocaleCopy(
        lang="ar",
        direction="rtl",
        ack_message=(
            "شكرًا لك — تم استلام طلبك بنجاح. "
            "سيتواصل معك فريقنا خلال يوم عمل واحد."
        ),
        confirmation_subject=(
            "تم استلام طلب العرض التوضيحي والاستفسار المؤسسي — Keystone by Asynx"
        ),
        badge="KEYSTONE BY ASYNX",
        headline="تم استلام طلبك",
        subheadline="شكرًا لتواصلك مع Keystone by Asynx",
        intro_template=(
            "مرحبًا {name}، شكرًا لتواصلك معنا بخصوص Keystone by Asynx. "
            "لقد استلمنا استفسارك بنجاح وسيقوم فريق هندسة الحلول بالرد عليك خلال يوم عمل واحد."
        ),
        summary_heading="ملخص الطلب",
        next_steps_heading="الخطوات التالية",
        next_steps_body=(
            "سيراجع مهندس الحلول في Asynx متطلبات النشر الخاصة بكم وسيتواصل معكم "
            "لتنسيق عرض توضيحي مخصص أو جلسة معمارية."
        ),
        footer_template=(
            "Keystone by Asynx · يمكنك الرد مباشرة على هذا البريد أو مراسلتنا على {contact_email}"
        ),
        label_name="الاسم",
        label_email="البريد الإلكتروني",
        label_company="الشركة",
        label_role="المنصب",
        label_phone="الهاتف",
        label_team_size="حجم الفريق",
        label_posture="نمط النشر",
        label_message="الرسالة",
        postures={
            "sandbox": "بيئة تقييم مُدارة (Sandbox)",
            "byok": "استخدام مفاتيحك الخاصة (BYOK)",
            "private": "نشر خاص / استضافة ذاتية",
            "unsure": "بحاجة إلى استشارة معمارية",
        },
    ),
    "de": _LocaleCopy(
        lang="de",
        direction="ltr",
        ack_message=(
            "Vielen Dank — Ihre Anfrage ist eingegangen. "
            "Unser Team meldet sich innerhalb eines Werktags bei Ihnen."
        ),
        confirmation_subject=(
            "Ihre Demo- und Enterprise-Anfrage bei Keystone by Asynx ist eingegangen"
        ),
        badge="KEYSTONE BY ASYNX",
        headline="Anfrage eingegangen",
        subheadline="Vielen Dank für Ihre Kontaktaufnahme mit Keystone by Asynx",
        intro_template=(
            "Hallo {name}, vielen Dank für Ihr Interesse an Keystone by Asynx. "
            "Wir haben Ihre Anfrage erhalten und unser Solutions-Engineering-Team "
            "meldet sich innerhalb eines Werktags bei Ihnen."
        ),
        summary_heading="Zusammenfassung Ihrer Anfrage",
        next_steps_heading="Wie es weitergeht",
        next_steps_body=(
            "Ein Asynx-Lösungsarchitekt prüft Ihre gewünschte Bereitstellungsoption "
            "und kontaktiert Sie für eine individuelle Demo oder Architekturberatung."
        ),
        footer_template=(
            "Keystone by Asynx · Antworten Sie direkt auf diese E-Mail oder schreiben Sie an {contact_email}"
        ),
        label_name="Name",
        label_email="E-Mail",
        label_company="Unternehmen",
        label_role="Rolle",
        label_phone="Telefon",
        label_team_size="Teamgröße",
        label_posture="Bereitstellungsmodell",
        label_message="Nachricht",
        postures={
            "sandbox": "Verwaltete Evaluierungs-Sandbox",
            "byok": "Bring Your Own Key (BYOK)",
            "private": "Private / Self-Hosted Bereitstellung",
            "unsure": "Architekturberatung gewünscht",
        },
    ),
    "fr": _LocaleCopy(
        lang="fr",
        direction="ltr",
        ack_message=(
            "Merci — votre demande a bien été reçue. "
            "Notre équipe vous répondra sous un jour ouvré."
        ),
        confirmation_subject=(
            "Nous avons bien reçu votre demande de démo Keystone by Asynx"
        ),
        badge="KEYSTONE BY ASYNX",
        headline="Demande reçue",
        subheadline="Merci d'avoir contacté Keystone by Asynx",
        intro_template=(
            "Bonjour {name}, merci pour votre intérêt pour Keystone by Asynx. "
            "Nous avons bien reçu votre demande et notre équipe d'ingénierie solutions "
            "vous répondra sous un jour ouvré."
        ),
        summary_heading="Récapitulatif de votre demande",
        next_steps_heading="Prochaines étapes",
        next_steps_body=(
            "Un architecte solutions Asynx analysera votre mode de déploiement souhaité "
            "et vous contactera pour planifier une démonstration personnalisée."
        ),
        footer_template=(
            "Keystone by Asynx · Répondez directement à cet e-mail ou écrivez à {contact_email}"
        ),
        label_name="Nom",
        label_email="E-mail",
        label_company="Entreprise",
        label_role="Poste",
        label_phone="Téléphone",
        label_team_size="Taille de l'équipe",
        label_posture="Mode de déploiement",
        label_message="Message",
        postures={
            "sandbox": "Bac à sable d'évaluation géré",
            "byok": "Bring Your Own Key (BYOK)",
            "private": "Déploiement privé / auto-hébergé",
            "unsure": "Conseil d'architecture souhaité",
        },
    ),
    "es": _LocaleCopy(
        lang="es",
        direction="ltr",
        ack_message=(
            "Gracias — hemos recibido tu solicitud. "
            "Nuestro equipo te responderá en un plazo de un día hábil."
        ),
        confirmation_subject=(
            "Recibimos tu solicitud de demo y contacto empresarial — Keystone by Asynx"
        ),
        badge="KEYSTONE BY ASYNX",
        headline="Solicitud recibida",
        subheadline="Gracias por contactar con Keystone by Asynx",
        intro_template=(
            "Hola {name}, gracias por tu interés en Keystone by Asynx. "
            "Hemos recibido tu consulta y nuestro equipo de ingeniería de soluciones "
            "se pondrá en contacto contigo en un día hábil."
        ),
        summary_heading="Resumen de tu solicitud",
        next_steps_heading="Próximos pasos",
        next_steps_body=(
            "Un arquitecto de soluciones de Asynx revisará tu modelo de despliegue y "
            "te contactará para coordinar una demostración personalizada."
        ),
        footer_template=(
            "Keystone by Asynx · Responde directamente a este correo o escríbenos a {contact_email}"
        ),
        label_name="Nombre",
        label_email="Correo electrónico",
        label_company="Empresa",
        label_role="Cargo",
        label_phone="Teléfono",
        label_team_size="Tamaño del equipo",
        label_posture="Modelo de despliegue",
        label_message="Mensaje",
        postures={
            "sandbox": "Sandbox de evaluación gestionado",
            "byok": "Trae tu propia clave (BYOK)",
            "private": "Despliegue privado / autoalojado",
            "unsure": "Necesito asesoría de arquitectura",
        },
    ),
}


def get_localized_ack_message(locale: SupportedLocale) -> str:
    """Return the localized HTTP acknowledgment string for the given locale."""
    return _LOCALE_COPY.get(locale, _LOCALE_COPY["en"]).ack_message


def _sanitize_header_value(value: str) -> str:
    """Remove CR/LF characters to prevent SMTP header injection."""
    return re.sub(r"[\r\n]+", " ", value).strip()


def _escape_html_multiline(value: str) -> str:
    """Escape HTML entities and preserve line breaks safely for email bodies."""
    return html.escape(value, quote=True).replace("\n", "<br />")


def _render_branded_email_html(
    *,
    lang: str,
    direction: str,
    badge_text: str,
    headline: str,
    subheadline: str,
    intro_html: str,
    section_heading: str,
    rows: List[Tuple[str, str]],
    message_label: str,
    message_html: str,
    message_direction: Optional[str] = None,
    next_steps_heading: Optional[str] = None,
    next_steps_body: Optional[str] = None,
    footer_text: str,
) -> str:
    """Render a branded Keystone HTML email matching the Alabaster/Obsidian/Cobalt theme."""
    align = "right" if direction == "rtl" else "left"
    msg_dir = message_direction or direction
    msg_align = "right" if msg_dir == "rtl" else "left"

    rows_html_parts: List[str] = []
    for idx, (label, safe_value_html) in enumerate(rows):
        border_top = "border-top:1px solid #E7E5E4;" if idx > 0 else ""
        rows_html_parts.append(
            f"""
            <tr>
              <td style="{border_top}padding:11px 14px;width:36%;font-size:13px;font-weight:600;color:#52525B;text-align:{align};vertical-align:top;background-color:#FAF9F7;">
                {html.escape(label, quote=True)}
              </td>
              <td style="{border_top}padding:11px 14px;width:64%;font-size:14px;color:#14161A;text-align:{align};vertical-align:top;word-break:break-word;">
                {safe_value_html}
              </td>
            </tr>
            """
        )

    next_steps_block = ""
    if next_steps_heading and next_steps_body:
        next_steps_block = f"""
        <div style="margin-top:24px;padding:16px 18px;background-color:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;text-align:{align};">
          <div style="font-size:13px;font-weight:700;color:#1D4ED8;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">
            {html.escape(next_steps_heading, quote=True)}
          </div>
          <div style="font-size:14px;line-height:1.6;color:#1E3A8A;">
            {html.escape(next_steps_body, quote=True)}
          </div>
        </div>
        """

    return f"""<!DOCTYPE html>
<html lang="{html.escape(lang, quote=True)}" dir="{direction}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{html.escape(headline, quote=True)}</title>
</head>
<body dir="{direction}" style="margin:0;padding:0;background-color:#FAF9F7;color:#14161A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF9F7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" dir="{direction}" style="max-width:640px;background-color:#FFFFFF;border:1px solid #E7E5E4;border-radius:14px;overflow:hidden;box-shadow:0 4px 18px rgba(20,22,26,0.06);">
          <tr>
            <td style="background-color:#14161A;padding:28px 32px;border-bottom:3px solid #1D4ED8;text-align:{align};">
              <div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#1D4ED8;color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:0.08em;">
                {html.escape(badge_text, quote=True)}
              </div>
              <h1 style="margin:14px 0 4px 0;font-size:22px;line-height:1.3;font-weight:700;color:#FAF9F7;">
                {html.escape(headline, quote=True)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.5;color:#A1A1AA;">
                {html.escape(subheadline, quote=True)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;text-align:{align};">
              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:#27272A;">
                {intro_html}
              </p>
              <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#1D4ED8;margin-bottom:10px;">
                {html.escape(section_heading, quote=True)}
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" dir="{direction}" style="border:1px solid #E7E5E4;border-radius:10px;overflow:hidden;border-collapse:separate;">
                {''.join(rows_html_parts)}
              </table>
              <div style="margin-top:20px;text-align:{msg_align};" dir="{msg_dir}">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#52525B;margin-bottom:8px;text-align:{align};">
                  {html.escape(message_label, quote=True)}
                </div>
                <div style="padding:14px 16px;background-color:#FAF9F7;border:1px solid #E7E5E4;border-radius:10px;font-size:14px;line-height:1.65;color:#14161A;word-break:break-word;">
                  {message_html}
                </div>
              </div>
              {next_steps_block}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#FAF9F7;border-top:1px solid #E7E5E4;text-align:{align};font-size:12px;line-height:1.5;color:#71717A;">
              {html.escape(footer_text, quote=True)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def _render_plain_text(
    *,
    headline: str,
    intro: str,
    section_heading: str,
    rows: List[Tuple[str, str]],
    message_label: str,
    message: str,
    next_steps_heading: Optional[str] = None,
    next_steps_body: Optional[str] = None,
    footer_text: str,
) -> str:
    """Render a clean plain-text fallback matching the HTML email structure."""
    lines = [
        headline,
        "=" * min(len(headline), 60),
        "",
        intro,
        "",
        section_heading,
        "-" * min(len(section_heading), 60),
    ]
    for label, value in rows:
        lines.append(f"{label}: {value}")
    lines.extend(["", f"{message_label}:", message])
    if next_steps_heading and next_steps_body:
        lines.extend(["", f"{next_steps_heading}:", next_steps_body])
    lines.extend(["", "---", footer_text])
    return "\n".join(lines)


def _build_internal_lead_message(
    payload: ContactSubmissionRequest,
    from_header: str,
    recipient_email: str,
) -> MIMEMultipart:
    """Build Email 1: internal lead brief sent to CONTACT_RECIPIENT_EMAIL."""
    en_copy = _LOCALE_COPY["en"]
    posture_label = en_copy.postures[payload.deployment_interest]
    lead_title = payload.company or payload.name
    subject = _sanitize_header_value(
        f"[Keystone Lead] {lead_title} — {posture_label}"
    )

    plain_rows: List[Tuple[str, str]] = [
        ("Name", payload.name),
        ("Email", payload.email),
        ("Company", payload.company or "—"),
        ("Role", payload.role or "—"),
        ("Phone", payload.phone or "—"),
        ("Team Size", payload.team_size or "—"),
        ("Deployment Posture", posture_label),
        ("Locale", payload.locale.upper()),
    ]
    if payload.source_url:
        plain_rows.append(("Source URL", payload.source_url))

    html_rows: List[Tuple[str, str]] = [
        ("Name", html.escape(payload.name, quote=True)),
        (
            "Email",
            f'<a href="mailto:{html.escape(payload.email, quote=True)}" style="color:#1D4ED8;text-decoration:none;font-weight:600;">'
            f"{html.escape(payload.email, quote=True)}</a>",
        ),
        ("Company", html.escape(payload.company or "—", quote=True)),
        ("Role", html.escape(payload.role or "—", quote=True)),
        ("Phone", html.escape(payload.phone or "—", quote=True)),
        ("Team Size", html.escape(payload.team_size or "—", quote=True)),
        (
            "Deployment Posture",
            f'<span style="display:inline-block;padding:2px 8px;border-radius:6px;background-color:#EFF6FF;color:#1D4ED8;font-weight:600;font-size:13px;">'
            f"{html.escape(posture_label, quote=True)}</span>",
        ),
        ("Locale", html.escape(payload.locale.upper(), quote=True)),
    ]
    if payload.source_url:
        html_rows.append(("Source URL", html.escape(payload.source_url, quote=True)))

    intro_plain = (
        f"A new Keystone contact / enterprise demo inquiry was submitted by "
        f"{payload.name} ({payload.email})."
    )
    intro_html = (
        f"A new Keystone contact / enterprise demo inquiry was submitted by "
        f"<strong>{html.escape(payload.name, quote=True)}</strong> "
        f"({html.escape(payload.email, quote=True)})."
    )
    footer_text = (
        "Keystone Lead Notification · Reply directly to respond to the submitter."
    )

    text_body = _render_plain_text(
        headline="New Keystone Demo & Enterprise Lead",
        intro=intro_plain,
        section_heading="Lead Details",
        rows=plain_rows,
        message_label="Inquiry Message",
        message=payload.message,
        footer_text=footer_text,
    )
    html_body = _render_branded_email_html(
        lang="en",
        direction="ltr",
        badge_text="NEW KEYSTONE LEAD",
        headline="Demo & Enterprise Inquiry",
        subheadline=f"Submitted via Keystone Contact ({payload.locale.upper()})",
        intro_html=intro_html,
        section_heading="Lead Details",
        rows=html_rows,
        message_label="Inquiry Message",
        message_html=_escape_html_multiline(payload.message),
        message_direction="rtl" if payload.locale == "ar" else "ltr",
        footer_text=footer_text,
    )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = from_header
    msg["To"] = _sanitize_header_value(recipient_email)
    msg["Reply-To"] = _sanitize_header_value(payload.email)
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=settings.SMTP_FROM_EMAIL.split("@")[-1])
    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))
    return msg


def _build_user_confirmation_message(
    payload: ContactSubmissionRequest,
    from_header: str,
    reply_to_email: str,
) -> MIMEMultipart:
    """Build Email 2: localized confirmation copy sent to the submitter."""
    copy = _LOCALE_COPY.get(payload.locale, _LOCALE_COPY["en"])
    posture_label = copy.postures[payload.deployment_interest]

    plain_rows: List[Tuple[str, str]] = [
        (copy.label_name, payload.name),
        (copy.label_email, payload.email),
        (copy.label_posture, posture_label),
    ]
    if payload.company:
        plain_rows.append((copy.label_company, payload.company))
    if payload.role:
        plain_rows.append((copy.label_role, payload.role))
    if payload.phone:
        plain_rows.append((copy.label_phone, payload.phone))
    if payload.team_size:
        plain_rows.append((copy.label_team_size, payload.team_size))

    html_rows: List[Tuple[str, str]] = [
        (label, html.escape(value, quote=True)) for label, value in plain_rows
    ]

    intro_plain = copy.intro_template.format(name=payload.name)
    intro_html = html.escape(copy.intro_template, quote=True).format(
        name=f"<strong>{html.escape(payload.name, quote=True)}</strong>"
    )
    footer_text = copy.footer_template.format(contact_email=reply_to_email)

    text_body = _render_plain_text(
        headline=copy.headline,
        intro=intro_plain,
        section_heading=copy.summary_heading,
        rows=plain_rows,
        message_label=copy.label_message,
        message=payload.message,
        next_steps_heading=copy.next_steps_heading,
        next_steps_body=copy.next_steps_body,
        footer_text=footer_text,
    )
    html_body = _render_branded_email_html(
        lang=copy.lang,
        direction=copy.direction,
        badge_text=copy.badge,
        headline=copy.headline,
        subheadline=copy.subheadline,
        intro_html=intro_html,
        section_heading=copy.summary_heading,
        rows=html_rows,
        message_label=copy.label_message,
        message_html=_escape_html_multiline(payload.message),
        message_direction=copy.direction,
        next_steps_heading=copy.next_steps_heading,
        next_steps_body=copy.next_steps_body,
        footer_text=footer_text,
    )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = _sanitize_header_value(copy.confirmation_subject)
    msg["From"] = from_header
    msg["To"] = _sanitize_header_value(payload.email)
    msg["Reply-To"] = _sanitize_header_value(reply_to_email)
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=settings.SMTP_FROM_EMAIL.split("@")[-1])
    msg["Auto-Submitted"] = "auto-replied"
    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))
    return msg


def _send_smtp_messages_sync(payload: ContactSubmissionRequest) -> Tuple[bool, bool]:
    """Send internal lead notification and user confirmation synchronously over SMTP."""
    from_header = formataddr(
        (
            _sanitize_header_value(settings.SMTP_FROM_NAME),
            _sanitize_header_value(settings.SMTP_FROM_EMAIL),
        )
    )
    internal_msg = _build_internal_lead_message(
        payload=payload,
        from_header=from_header,
        recipient_email=settings.CONTACT_RECIPIENT_EMAIL,
    )
    user_msg = _build_user_confirmation_message(
        payload=payload,
        from_header=from_header,
        reply_to_email=settings.CONTACT_RECIPIENT_EMAIL,
    )

    use_ssl = settings.SMTP_USE_SSL or settings.SMTP_PORT == 465
    tls_context = ssl.create_default_context()

    if use_ssl:
        server: smtplib.SMTP = smtplib.SMTP_SSL(
            host=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            timeout=_SMTP_TIMEOUT_SECONDS,
            context=tls_context,
        )
    else:
        server = smtplib.SMTP(
            host=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            timeout=_SMTP_TIMEOUT_SECONDS,
        )

    email_sent = False
    user_copy_sent = False

    with server:
        server.ehlo()
        if not use_ssl and settings.SMTP_USE_TLS:
            server.starttls(context=tls_context)
            server.ehlo()

        server.login(settings.SMTP_USER or "", settings.SMTP_PASSWORD or "")
        server.send_message(internal_msg)
        email_sent = True

        try:
            server.send_message(user_msg)
            user_copy_sent = True
        except Exception as exc:
            logger.warning(
                "SMTP internal lead sent, but submitter confirmation failed",
                extra={"error_type": type(exc).__name__},
            )

    return email_sent, user_copy_sent


async def send_contact_emails(payload: ContactSubmissionRequest) -> Tuple[bool, bool]:
    """Validate SMTP credentials and dispatch lead & confirmation emails via threadpool."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "SMTP_NOT_CONFIGURED",
                "message": "Contact email delivery is currently unavailable.",
            },
        )

    try:
        return await asyncio.to_thread(_send_smtp_messages_sync, payload)
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(
            "SMTP delivery failed for contact submission",
            extra={
                "smtp_host": settings.SMTP_HOST,
                "smtp_port": settings.SMTP_PORT,
                "error_type": type(exc).__name__,
            },
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "SMTP_DELIVERY_FAILED",
                "message": "Unable to deliver contact request at this time.",
            },
        ) from exc


def _normalize_twenty_rest_base(raw_url: str) -> str:
    """Return the Twenty CRM REST base URL ending cleanly with ``/rest``."""
    base = raw_url.strip().rstrip("/")
    return base if base.endswith("/rest") else f"{base}/rest"


def _extract_twenty_id(resp_json: Any, op_key: str) -> Optional[str]:
    """Defensively extract created record ID from Twenty REST response shapes."""
    if not isinstance(resp_json, dict):
        return None
    flat_id = resp_json.get("id")
    if isinstance(flat_id, str) and flat_id:
        return flat_id
    data = resp_json.get("data")
    if isinstance(data, dict):
        data_id = data.get("id")
        if isinstance(data_id, str) and data_id:
            return data_id
        op_obj = data.get(op_key)
        if isinstance(op_obj, dict):
            op_id = op_obj.get("id")
            if isinstance(op_id, str) and op_id:
                return op_id
    return None


def _split_full_name(full_name: str) -> Tuple[str, str]:
    """Split a full name into (firstName, lastName) for Twenty CRM person records."""
    parts = [part for part in full_name.strip().split() if part]
    if not parts:
        return ("Unknown", "")
    if len(parts) == 1:
        return (parts[0], "")
    return (parts[0], " ".join(parts[1:]))


def _infer_company_domain(
    company: Optional[str],
    email: str,
) -> Optional[Tuple[str, str]]:
    """Infer ``(primaryLinkUrl, primaryLinkLabel)`` from work email or domain-like company."""
    _, _, email_domain = email.partition("@")
    email_domain = email_domain.strip().lower()
    if email_domain and "." in email_domain and email_domain not in _FREE_EMAIL_DOMAINS:
        return (f"https://{email_domain}", email_domain)

    if company:
        match = _DOMAIN_LIKE_RE.match(company.strip().lower())
        if match:
            domain = match.group(1)
            if domain not in _FREE_EMAIL_DOMAINS:
                return (f"https://{domain}", domain)

    return None


async def _twenty_post(
    client: httpx.AsyncClient,
    url: str,
    headers: Dict[str, str],
    body: Dict[str, Any],
    op_key: str,
) -> Optional[str]:
    """POST to a Twenty CRM REST endpoint and return the created entity ID if successful."""
    response = await client.post(url, headers=headers, json=body)
    if response.status_code >= 400:
        logger.warning(
            "Twenty CRM POST returned non-success status",
            extra={"endpoint": op_key, "status_code": response.status_code},
        )
        return None
    try:
        resp_json = response.json()
    except ValueError:
        return None
    return _extract_twenty_id(resp_json, op_key)


async def push_lead_to_twenty_crm(payload: ContactSubmissionRequest) -> bool:
    """Push a contact lead to Twenty CRM (company, person, opportunity, note).

    Skips gracefully returning ``False`` when Twenty CRM is unconfigured or unreachable,
    so SMTP delivery never fails due to CRM issues.
    """
    if not settings.TWENTY_API_URL or not settings.TWENTY_API_KEY:
        return False

    rest_base = _normalize_twenty_rest_base(settings.TWENTY_API_URL)
    headers = {
        "Authorization": f"Bearer {settings.TWENTY_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    company_id: Optional[str] = None
    person_id: Optional[str] = None
    opportunity_id: Optional[str] = None

    try:
        async with httpx.AsyncClient(timeout=_CRM_TIMEOUT_SECONDS) as client:
            if payload.company:
                try:
                    company_body: Dict[str, Any] = {"name": payload.company}
                    domain_info = _infer_company_domain(payload.company, payload.email)
                    if domain_info:
                        company_body["domainName"] = {
                            "primaryLinkUrl": domain_info[0],
                            "primaryLinkLabel": domain_info[1],
                            "additionalLinks": [],
                        }
                    company_id = await _twenty_post(
                        client,
                        f"{rest_base}/companies",
                        headers,
                        company_body,
                        "createCompany",
                    )
                    if company_id is None and "domainName" in company_body:
                        company_id = await _twenty_post(
                            client,
                            f"{rest_base}/companies",
                            headers,
                            {"name": payload.company},
                            "createCompany",
                        )
                except Exception as exc:
                    logger.warning(
                        "Twenty CRM company creation failed",
                        extra={"error_type": type(exc).__name__},
                    )

            first_name, last_name = _split_full_name(payload.name)
            try:
                person_body: Dict[str, Any] = {
                    "name": {"firstName": first_name, "lastName": last_name},
                    "emails": {
                        "primaryEmail": payload.email,
                        "additionalEmails": [],
                    },
                    "jobTitle": payload.role or "",
                }
                if company_id:
                    person_body["companyId"] = company_id
                if payload.phone:
                    person_body["phones"] = {
                        "primaryPhoneNumber": payload.phone,
                        "primaryPhoneCountryCode": "",
                        "additionalPhones": [],
                    }
                person_id = await _twenty_post(
                    client,
                    f"{rest_base}/people",
                    headers,
                    person_body,
                    "createPerson",
                )
                if person_id is None and "phones" in person_body:
                    person_body.pop("phones", None)
                    person_id = await _twenty_post(
                        client,
                        f"{rest_base}/people",
                        headers,
                        person_body,
                        "createPerson",
                    )
            except Exception as exc:
                logger.warning(
                    "Twenty CRM person creation failed",
                    extra={"error_type": type(exc).__name__},
                )

            try:
                opp_body: Dict[str, Any] = {
                    "name": f"Keystone Demo — {payload.company or payload.name}",
                    "stage": "NEW",
                }
                if company_id:
                    opp_body["companyId"] = company_id
                if person_id:
                    opp_body["pointOfContactId"] = person_id
                opportunity_id = await _twenty_post(
                    client,
                    f"{rest_base}/opportunities",
                    headers,
                    opp_body,
                    "createOpportunity",
                )
            except Exception as exc:
                logger.warning(
                    "Twenty CRM opportunity creation failed",
                    extra={"error_type": type(exc).__name__},
                )

            try:
                en_posture = _LOCALE_COPY["en"].postures[payload.deployment_interest]
                note_lines = [
                    f"Submitter: {payload.name} <{payload.email}>",
                    f"Deployment Interest: {en_posture} ({payload.deployment_interest})",
                    f"Team Size: {payload.team_size or 'N/A'}",
                    f"Role: {payload.role or 'N/A'}",
                    f"Phone: {payload.phone or 'N/A'}",
                    f"Locale: {payload.locale}",
                ]
                if payload.source_url:
                    note_lines.append(f"Source URL: {payload.source_url}")
                note_lines.extend(["", "Message:", payload.message])
                note_text = "\n".join(note_lines)
                note_markdown = "\n".join(
                    [
                        f"**Submitter:** {payload.name} (`{payload.email}`)",
                        f"**Deployment Interest:** {en_posture} (`{payload.deployment_interest}`)",
                        f"**Team Size:** {payload.team_size or 'N/A'}",
                        f"**Role:** {payload.role or 'N/A'}",
                        f"**Phone:** {payload.phone or 'N/A'}",
                        f"**Locale:** `{payload.locale}`",
                        *(
                            [f"**Source URL:** {payload.source_url}"]
                            if payload.source_url
                            else []
                        ),
                        "",
                        "**Message:**",
                        payload.message,
                    ]
                )
                note_body = {
                    "title": f"Keystone Contact — {payload.company or payload.name}",
                    "body": note_text,
                    "bodyV2": {"markdown": note_markdown},
                }
                note_id = await _twenty_post(
                    client,
                    f"{rest_base}/notes",
                    headers,
                    note_body,
                    "createNote",
                )
                if note_id and (company_id or person_id or opportunity_id):
                    target_body: Dict[str, Any] = {"noteId": note_id}
                    if company_id:
                        target_body["companyId"] = company_id
                    if person_id:
                        target_body["personId"] = person_id
                    if opportunity_id:
                        target_body["opportunityId"] = opportunity_id
                    await _twenty_post(
                        client,
                        f"{rest_base}/noteTargets",
                        headers,
                        target_body,
                        "createNoteTarget",
                    )
            except Exception as exc:
                logger.warning(
                    "Twenty CRM note creation failed",
                    extra={"error_type": type(exc).__name__},
                )
    except Exception as exc:
        logger.warning(
            "Twenty CRM sync encountered unexpected error",
            extra={"error_type": type(exc).__name__},
        )
        return False

    return bool(company_id or person_id or opportunity_id)


async def process_contact_submission(
    payload: ContactSubmissionRequest,
) -> Tuple[bool, bool, bool]:
    """Send SMTP emails and sync the lead to Twenty CRM."""
    email_sent, user_copy_sent = await send_contact_emails(payload)
    crm_synced = await push_lead_to_twenty_crm(payload)
    return email_sent, user_copy_sent, crm_synced
