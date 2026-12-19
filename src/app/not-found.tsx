import { homePath } from "@/config/site";
export default function Missing() {
  return (
    <main>
      <section>
        <h1>404</h1>
        <a href={homePath}>Return home</a>
      </section>
    </main>
  );
}
