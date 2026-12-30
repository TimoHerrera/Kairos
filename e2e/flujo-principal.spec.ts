import { expect, test, type Page } from "@playwright/test";

/**
 * El flujo de la tesis de punta a punta:
 * entrar a la demo → bienvenida → entra una propiedad → aviso → oportunidad
 * → mensaje por WhatsApp → "Enviado a Martina" → nota de voz que actualiza la ficha.
 */

/** WhatsApp no se abre de verdad: se guarda el link para revisarlo. */
async function interceptarWhatsApp(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __links: string[] }).__links = [];
    window.open = ((url?: string | URL) => {
      (window as unknown as { __links: string[] }).__links.push(String(url));
      return null;
    }) as typeof window.open;
  });
}

async function entrarALaDemo(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Probar la demo" }).click();
  // La primera vez: bienvenida en tres pasos.
  await expect(page).toHaveURL(/\/bienvenida/);
  await expect(page.getByRole("heading", { name: /Tus clientes son tuyos/ })).toBeVisible();
  await page.getByRole("checkbox", { name: /acepto la política/ }).check();
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(page.getByRole("heading", { name: "Dos permisos, y para qué" })).toBeVisible();
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page).toHaveURL(/\/hoy/);
}

test("de la propiedad nueva al mensaje enviado", async ({ page }) => {
  await interceptarWhatsApp(page);
  await entrarALaDemo(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lucía");
  await expect(page.getByText(/2 oportunidades nuevas/)).toBeVisible();

  // Perfil → Demo → Simular propiedad nueva: entra Fitz Roy 1800 y le sirve a Martina.
  await page.getByRole("link", { name: "Perfil", exact: true }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Simular propiedad nueva" }).click();
  await expect(page).toHaveURL(/\/hoy/);
  const aviso = page.locator("article").filter({ hasText: "Esta propiedad le sirve a Martina", visible: true });
  await expect(aviso).toContainText("Fitz Roy 1800");

  // El aviso lleva a la oportunidad, con el anillo y la explicación.
  await aviso.getByRole("link", { name: "Avisar a Martina" }).click();
  await expect(page).toHaveURL(/\/oportunidad\//);
  await expect(page.getByRole("img", { name: /% de encaje/ })).toBeVisible();
  await expect(page.getByText("Encaja muy bien")).toBeVisible();
  await expect(page.getByText(/Cumple \d de las \d cosas que busca/)).toBeVisible();
  await expect(page.getByText("No se parece a lo que descartó")).toBeVisible();

  // Mensaje por WhatsApp: armado, con tonos.
  await page.getByRole("button", { name: "Mandársela a Martina" }).click();
  const hoja = page.getByRole("dialog", { name: "Mensaje para Martina" });
  const mensaje = hoja.getByRole("textbox", { name: "Mensaje para Martina" });
  await expect(mensaje).toHaveValue(/Hola Martina, acaba de entrar algo que encaja con lo que buscás: 3 ambientes en Fitz Roy al 1800/);
  await hoja.getByRole("button", { name: "Más corto" }).click();
  await expect(mensaje).toHaveValue(/^Hola Martina! Entró/);
  await hoja.getByRole("button", { name: "Enviar por WhatsApp" }).click();

  await expect(page.getByText("Enviado a Martina").first()).toBeVisible();
  const links = await page.evaluate(() => (window as unknown as { __links: string[] }).__links);
  expect(links[0]).toMatch(/^https:\/\/wa\.me\/5491155550101\?text=Hola%20Martina!/);
});

test("una nota de voz actualiza la ficha y dice qué cambió", async ({ page }) => {
  await entrarALaDemo(page);
  await page.getByRole("link", { name: "Clientes", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/clientes$/);
  await page.locator('a[href^="/clientes/"]').filter({ hasText: "Martina Gómez", visible: true }).click();
  await expect(page).toHaveURL(/\/clientes\/.+/);
  await expect(page.getByText("Busca 3 ambientes en").filter({ visible: true }).first()).toBeVisible();

  await page.getByRole("link", { name: "Nueva nota" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Contame cómo te fue" })).toBeVisible();
  // Sin micrófono en el test: la nota de ejemplo.
  const ejemplo = page.getByRole("button", { name: "Usar la nota de ejemplo" }).first();
  if (await ejemplo.isVisible()) await ejemplo.click();
  await page.getByRole("button", { name: "Empezar a grabar" }).click();
  await expect(page.getByText("Listo · entendí todo")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Armar ficha" }).click();

  await expect(page.getByRole("heading", { name: "Actualicé la ficha de Martina" })).toBeVisible();
  await expect(page.getByText("Subió el tope a USD 185.000")).toBeVisible();
  await expect(page.getByText("Le importa: cochera")).toBeVisible();
});

test("el teléfono y el email dictados van a la ficha, no a la IA", async ({ page }) => {
  await entrarALaDemo(page);
  await page.goto("/nota");
  await page.getByRole("button", { name: "Escribir", exact: true }).click();
  await page.getByLabel("Tu nota").fill("Vi a Rosa Pérez. Busca 2 ambientes en Belgrano, hasta 150 mil dólares. Su celular es 11 5555 0177 y su mail rosa arroba example punto com.");
  const pedido = page.waitForRequest("**/api/ai/extract");
  await page.getByRole("button", { name: "Armar ficha" }).click();
  const enviado = (await pedido).postData() ?? "";
  expect(enviado).toContain("Su celular es [teléfono] y su mail [email].");
  expect(enviado).not.toMatch(/5555|0177|arroba/);

  await expect(page.getByRole("heading", { name: "Listo, guardé a Rosa Pérez" })).toBeVisible();
  await expect(page.getByText("Guardé su WhatsApp")).toBeVisible();
  await page.getByRole("link", { name: "Ver la ficha de Rosa" }).click();
  await expect(page.getByText("rosa@example.com").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText("+54 9 11 5555-0177").filter({ visible: true }).first()).toBeVisible();
});

test("un aviso compartido desde el portal espera el ingreso y llega al alta", async ({ page }) => {
  const link = "https://www.zonaprop.com.ar/propiedades/clasificado/veclapin-departamento-en-venta-palermo-soho-3-ambientes-51234567.html";
  await page.goto(`/compartir?title=${encodeURIComponent("Departamento en Palermo")}&text=${encodeURIComponent(`Mirá: ${link}?utm_source=share`)}`);
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/\/bienvenida/);
  await page.getByRole("checkbox", { name: /acepto la política/ }).check();
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("button", { name: "Empezar" }).click();

  await expect(page).toHaveURL(/\/propiedades\/nueva$/);
  await expect(page.getByRole("heading", { name: "Recibí el aviso de Zonaprop" })).toBeVisible();
  await expect(page.getByLabel("Link del aviso (opcional)")).toHaveValue(link);
  await page.getByRole("button", { name: "Seguir solo con el link" }).click();
  await expect(page.getByRole("heading", { name: "Revisá y guardá" })).toBeVisible();
  await expect(page.getByLabel("Barrio", { exact: true })).toHaveValue("Palermo");
  await expect(page.getByLabel("Ambientes", { exact: true })).toHaveValue("3");

  // Ya se usó: al volver a cargar una propiedad, el alta arranca de cero.
  await page.goto("/propiedades/nueva");
  await expect(page.getByRole("heading", { name: "Los datos de la propiedad" })).toBeVisible();
});

test("cada agente ve solo lo suyo", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("otra.agente@ejemplo.com");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/bienvenida/);
  await page.getByRole("checkbox", { name: /acepto la política/ }).check();
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByText("Todavía no hay oportunidades").filter({ visible: true })).toBeVisible();
  await page.getByRole("link", { name: "Clientes", exact: true }).filter({ visible: true }).click();
  await expect(page.getByText("Todavía no cargaste clientes").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Martina Gómez").filter({ visible: true })).toHaveCount(0);
});

test("lo que el aviso no dice no llega al mensaje", async ({ page }) => {
  await interceptarWhatsApp(page);
  await entrarALaDemo(page);
  await page.goto("/propiedades/nueva");
  await page.getByRole("button", { name: /Pegar/ }).click();
  await page.locator("#aviso").fill("Departamento en venta. Gurruchaga 1700, Palermo Soho. USD 172.000. 3 ambientes, 2 dormitorios. 4º piso con balcón. Muy luminoso. Apto crédito.");
  await page.getByRole("button", { name: /Leer|Completar|Armar/ }).click();
  await expect(page.getByRole("note")).toContainText("si da a una avenida");
  await expect(page.getByLabel("Da a avenida")).toHaveValue("");
  await expect(page.getByLabel("Balcón")).toHaveValue("si");
  await page.getByRole("button", { name: "Guardar propiedad" }).click();

  await page.goto("/bandeja");
  await page.getByRole("link").filter({ hasText: "Gurruchaga 1700", visible: true }).first().click();
  await expect(page.getByText("Sobre avenida: a confirmar")).toBeVisible();
  await page.getByRole("button", { name: "Mandársela a Martina" }).click();
  const mensaje = page.getByRole("dialog").getByRole("textbox", { name: "Mensaje para Martina" });
  await expect(mensaje).toHaveValue(/Gurruchaga al 1700.*No es planta baja\./);
  await expect(mensaje).not.toHaveValue(/avenida/);
});

test("lo ideal y lo mínimo de una nota quedan separados en la ficha", async ({ page }) => {
  await entrarALaDemo(page);
  await page.goto("/nota");
  await page.getByRole("button", { name: "Escribir", exact: true }).click();
  await page.getByLabel("Tu nota").fill("Vi a Rosa Pérez. Busca en Belgrano, hasta 150 mil dólares. Lo ideal es tener 3 dormitorios, 2 como mínimo. Necesita ascensor, quiere balcón y estaría bueno que tenga cochera.");
  await page.getByRole("button", { name: "Armar ficha" }).click();
  await expect(page.getByText("Dormitorios: mínimo 2, ideal 3")).toBeVisible();
  await expect(page.getByText("Imprescindible: ascensor")).toBeVisible();
  await page.getByRole("link", { name: "Ver la ficha de Rosa" }).click();
  await expect(page.getByText("mínimo 2 dormitorios (ideal 3)").filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Editar tipo" }).click();
  await expect(page.getByLabel("Dormitorios, mínimo")).toHaveValue("2");
  await expect(page.getByLabel("Dormitorios, ideal")).toHaveValue("3");
});

test("la prioridad de una característica se cambia tocándola en la ficha", async ({ page }) => {
  await entrarALaDemo(page);
  await page.getByRole("link", { name: "Clientes", exact: true }).filter({ visible: true }).click();
  await page.locator('a[href^="/clientes/"]').filter({ hasText: "Martina Gómez", visible: true }).click();
  const lista = (nombre: string) => page.getByRole("region", { name: nombre, exact: true });
  await expect(lista("Le importa")).toContainText("Balcón");

  await lista("Le importa").getByRole("button", { name: /^Balcón/ }).click();
  const hoja = page.getByRole("dialog", { name: "Balcón: ¿cuánto le importa?" });
  await expect(hoja.getByRole("button", { name: /^Le importa/ })).toHaveAttribute("aria-pressed", "true");
  await expect(hoja).not.toContainText(/must|should|could/i);
  await hoja.getByRole("button", { name: /^Imprescindible/ }).click();

  await expect(hoja).toBeHidden();
  await expect(lista("Imprescindible")).toContainText("Balcón");
  await expect(lista("Le importa")).not.toContainText("Balcón");

  // Queda guardado al volver a entrar.
  await page.reload();
  await expect(lista("Imprescindible")).toContainText("Balcón");
  await expect(lista("Le importa")).not.toContainText("Balcón");
});
