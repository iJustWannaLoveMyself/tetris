import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="sidebar page-panel">
      <title>Такой страницы нет — Тетрис</title>
      <h1 tabIndex={-1}>Такой страницы нет</h1>
      <p>Адрес введён с ошибкой или страница была удалена.</p>
      <div className="page-links">
        <Link to="/">Перейти к игре</Link>
        <Link to="/palettes">К палитрам</Link>
      </div>
    </section>
  );
}
