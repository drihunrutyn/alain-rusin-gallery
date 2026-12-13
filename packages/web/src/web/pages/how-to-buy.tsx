import { Link } from "wouter";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { contacts } from "../../shared/gallery";

const STEPS = [
  {
    title: "Заявка",
    body: "Выберите работу в каталоге или соберите подборку до 5 работ и отправьте в Telegram, WhatsApp, ВКонтакте или на почту.",
  },
  {
    title: "Подтверждение наличия",
    body: "Отправляем живые фото и видео при дневном свете, уточняем состояние и возможные варианты оформления.",
  },
  {
    title: "Бронь 48 часов",
    body: "Закрепляем работу за вами на 48 часов без предоплаты для примерки в интерьере или согласования с заказчиком.",
  },
  {
    title: "Оплата и доставка",
    body: "Оплата СБП или по счёту с чеком самозанятого. Отправка СДЭК или Почтой России в жёстком коробе за 1–3 дня либо самовывоз в Санкт-Петербурге.",
  },
];

export function HowToBuy() {
  return (
    <section className="container section">
      <Link to="/gallery" className="text-link" style={{ marginBottom: 24, display: "inline-flex" }}>
        <ArrowLeft size={14} /> В каталог
      </Link>

      <span className="eyebrow">Покупка и доставка</span>
      <h1>
        Как купить <em>работу</em>
      </h1>
      <p style={{ maxWidth: 680, color: "var(--muted)", marginTop: 12 }}>
        Оригиналы передаются напрямую из мастерской Алексея Русина (A Rusin), Санкт-Петербург.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20, marginTop: 40, borderBottom: "1px solid var(--border)", paddingBottom: 40 }}>
        {STEPS.map((step, i) => (
          <div key={step.title} style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: 24 }}>
            <span className="eyebrow">Шаг {i + 1}</span>
            <h3 style={{ marginTop: 8 }}>{step.title}</h3>
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>{step.body}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 32, marginTop: 40, borderBottom: "1px solid var(--border)", paddingBottom: 40 }}>
        <div>
          <h3>Доставка и упаковка</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 10 }}>
            СДЭК, Почта России или самовывоз в Санкт-Петербурге. Упаковка в жёсткий короб с влагозащитой и актом состояния. Отправка за 1–3 дня после оплаты.
          </p>
        </div>
        <div>
          <h3>Оплата и возврат</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 10 }}>
            СБП или оплата по счёту, чек самозанятого. Возврат по предварительному согласованию с актом состояния работы.
          </p>
        </div>
        <div>
          <h3>Оформление</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 10 }}>
            По запросу: рама, паспарту, стекло с УФ-защитой. Подбор оформляется отдельно после согласования интерьера.
          </p>
        </div>
      </div>

      <div style={{ marginTop: 40 }}>
        <h3>Образец сертификата подлинности</h3>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, marginBottom: 16 }}>
          Пометка: образец заполнения. В реальном сертификате указываются поля конкретной работы из каталога.
        </p>
        <div style={{ maxWidth: 520, background: "var(--surface)", border: "1px solid var(--border)", padding: 20 }}>
          <svg viewBox="0 0 520 300" style={{ width: "100%", height: "auto", display: "block", background: "#121212", border: "1px solid #2a2a2a" }} role="img" aria-label="Образец сертификата подлинности A Rusin">
            <rect x="16" y="16" width="488" height="268" fill="none" stroke="#b8996f" strokeOpacity="0.45" />
            <text x="260" y="54" textAnchor="middle" fill="#a6a29b" fontSize="11" letterSpacing="3">ОБРАЗЕЦ СЕРТИФИКАТА ПОДЛИННОСТИ</text>
            <text x="260" y="92" textAnchor="middle" fill="#edeae4" fontSize="28" fontFamily="Cormorant Garamond, serif">Алексей Русин · A Rusin</text>
            <text x="52" y="138" fill="#a6a29b" fontSize="12">Название:</text>
            <text x="160" y="138" fill="#edeae4" fontSize="13">{"{title}"}</text>
            <text x="52" y="166" fill="#a6a29b" fontSize="12">Кат. №:</text>
            <text x="160" y="166" fill="#edeae4" fontSize="12">{"{catalogNumber}"}</text>
            <text x="52" y="194" fill="#a6a29b" fontSize="12">Техника / размер:</text>
            <text x="160" y="194" fill="#edeae4" fontSize="12">{"{technique}, {dimensions}"}</text>
            <text x="52" y="222" fill="#a6a29b" fontSize="12">Год:</text>
            <text x="160" y="222" fill="#edeae4" fontSize="12">{"{year}"}</text>
            <line x1="330" y1="242" x2="468" y2="242" stroke="#a6a29b" strokeWidth="0.75" />
            <text x="399" y="258" textAnchor="middle" fill="#a6a29b" fontSize="10">подпись автора (образец)</text>
          </svg>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 36 }}>
        {contacts.filter((c) => ["Telegram", "WhatsApp", "ВКонтакте"].includes(c.label)).map((c) => (
          <a key={c.label} href={c.href} target="_blank" rel="noreferrer" className="button">
            {c.label} <ArrowUpRight size={14} />
          </a>
        ))}
      </div>
    </section>
  );
}
