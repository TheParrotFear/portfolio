import { PieChart, Plus, Sparkles } from 'lucide-react';

export default function EmptyStart({ onDemo, onAdd }: { onDemo: () => void; onAdd: () => void }) {
  return (
    <main className="empty-start card">
      <div className="empty-art" aria-hidden>
        <PieChart size={44} strokeWidth={1.6} />
      </div>
      <h1>Почніть рахувати свої гроші</h1>
      <p>
        Записуйте витрати й доходи, дивіться, куди йдуть гроші, та порівнюйте місяці. Усі дані зберігаються лише
        у вашому браузері.
      </p>
      <div className="empty-actions">
        <button className="btn btn-primary" onClick={onDemo}>
          <Sparkles size={18} /> Додати демо-дані
        </button>
        <button className="btn btn-ghost" onClick={onAdd}>
          <Plus size={18} /> Перший запис
        </button>
      </div>
    </main>
  );
}
