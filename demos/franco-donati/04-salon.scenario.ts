import { defineScenario } from "../../src/index.ts";
import { clickNavAndClean, dismissOverlays, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "04-salon",
	async run(scene) {
		await startCleanChapter(scene, "/admin/history");

		// 1. Click Salón -> enters fullscreen floorplan
		await scene.say(
			"Entramos a Salón: un plano interactivo a pantalla completa con ocupación en vivo y cuatro estados claros: libre, ocupada, cuenta pedida y reservada.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Salón", exact: true }, "Ir a Salón");
				await scene.pause(1200);
			},
		);

		// 2. REAL ACTION: Open free table (Mesa 2) & send to kitchen
		await scene.say("Tocamos una mesa libre, indicamos la cantidad de comensales, elegimos mozo y abrimos la mesa.", async () => {
			const freeTable = scene.page.locator("#salon-svg g.salon-table--free").first();
			const tableTarget = (await freeTable.isVisible().catch(() => false))
				? freeTable
				: scene.page.locator('#salon-svg g.salon-table[data-id="2"]').first();
			await scene.click(tableTarget, { label: "Abrir mesa libre" });
			const openModalBtn = scene.page.getByRole("button", { name: "Abrir mesa" });
			if (await openModalBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
				await scene.click({ role: "button", name: "2", exact: true }, { zoom: false, label: "2 comensales" });
				const mozoSel = scene.page.getByRole("combobox", { name: /Quién atiende/i });
				if (await mozoSel.isVisible().catch(() => false)) {
					await scene.select(mozoSel, { index: 1 }, { zoom: false, label: "Asignar mozo" }).catch(() => {});
				}
				await submitFormAndWait(scene, openModalBtn, "Confirmar abrir mesa");
			}
		});

		await scene.say(
			"En la comanda tocás productos para cargarlos, dejás notas para cocina y asignás cada plato a un comensal para dividir la cuenta sin líos.",
			async () => {
				const burgerBtn = scene.page.getByRole("button", { name: /Hamburguesa Clásica/i }).first();
				const cokeBtn = scene.page.getByRole("button", { name: /Coca-Cola 1\.5L/i }).first();
				await scene.click(burgerBtn, { label: "Agregar Hamburguesa" });
				await scene.pause(500);
				await scene.click(cokeBtn, { label: "Agregar Coca-Cola 1.5L" });
				await scene.pause(600);

				const noteInput = scene.page.getByPlaceholder(/Nota para cocina/i).first();
				if (await noteInput.isVisible().catch(() => false)) {
					await scene.type(noteInput, "Sin cebolla, bien cocido", { clear: true, label: "Nota para cocina" });
					await scene.press("Tab");
				}
				const seatSelects = scene.page.getByRole("combobox", { name: /De qué comensal es/i });
				if ((await seatSelects.count()) >= 1) {
					await scene.select(seatSelects.nth(0), { label: "C1" }, { zoom: false, label: "Comensal 1" }).catch(() => {});
				}
				if ((await seatSelects.count()) >= 2) {
					await scene.select(seatSelects.nth(1), { label: "C2" }, { zoom: false, label: "Comensal 2" }).catch(() => {});
				}
			},
		);

		await scene.say(
			"También tenés precuenta, pedir cuenta y cobro directo. Ahora mandamos la comanda a cocina y volvemos al plano.",
			async () => {
				const precuenta = scene.page.getByRole("link", { name: /Precuenta de la mesa/i }).first();
				if (await precuenta.isVisible().catch(() => false)) {
					await scene.hover(precuenta, { dwell: 450, label: "Precuenta" });
				}
				const pedirCuenta = scene.page.getByRole("button", { name: /Pedir cuenta/i }).first();
				if (await pedirCuenta.isVisible().catch(() => false)) {
					await scene.hover(pedirCuenta, { dwell: 400, label: "Pedir cuenta" });
				}
				const sendBtn = scene.page.getByRole("button", { name: /Enviar a cocina/i }).first();
				await scene.click(sendBtn, { label: "Enviar a cocina" });
				await scene.pause(1500);
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver al plano");
				await scene.pause(1800);
			},
		);

		// 3. Cocina (KDS)
		await scene.say(
			"En Cocina, la pantalla KDS se actualiza sola cada cinco segundos con mesas y delivery. Al marcar Listo, avisa al salón en tiempo real.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Cocina/i }, "Abrir Cocina");
				await scene.pause(800);
				await scene.hover({ label: /Imprimir comandas en papel/i }, { dwell: 450, label: "Imprimir comandas" });
				const todoListo = scene.page.getByRole("button", { name: "Todo listo" }).last();
				const listo = scene.page.getByRole("button", { name: "Listo", exact: true }).last();
				if (await todoListo.isVisible().catch(() => false)) {
					await scene.click(todoListo, { label: "Marcar comanda lista" });
				} else if (await listo.isVisible().catch(() => false)) {
					await scene.click(listo, { label: "Marcar ítem listo" });
				}
				await scene.pause(1200);
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver a Salón con aviso listo");
				await scene.pause(1500);
			},
		);

		// 4. Reservas
		await scene.say(
			"En Reservas agendás clientes por fecha y hora: las mesas reservadas aparecen bloqueadas en el plano dos horas antes.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Reservas/i }, "Abrir Reservas");
				await scene.type({ label: "Nombre" }, "Martín López", { clear: true, label: "Nombre reserva" });
				await scene.type({ label: "Personas" }, "4", { clear: true, label: "4 personas" });
				await scene.type({ label: "Hora" }, "21:00", { clear: true, label: "Hora 21:00" });
				await scene.select({ label: "Mesa" }, { index: 2 }, { zoom: false, label: "Elegir Mesa" }).catch(() => {});
				await scene.type({ label: "Notas" }, "Cumpleaños", { clear: true, label: "Nota Cumpleaños" });
				await submitFormAndWait(scene, { role: "button", name: "Guardar reserva" }, "Guardar reserva");
				await scene.pause(1800);
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver a Salón");
			},
		);

		// 5. Mozos
		await scene.say(
			"En Mozos cargás a tu equipo de salón sin consumir usuarios del plan, para ver ventas y comandas por cada mozo.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Mozos/i }, "Abrir Mozos");
				await scene.type({ label: "Nombre" }, "Sofía M.", { clear: true, label: "Nuevo mozo" });
				await submitFormAndWait(scene, { role: "button", name: "+ Agregar mozo" }, "Agregar mozo");
				await scene.pause(1600);
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver a Salón");
			},
		);

		// 6. QR de mesas
		await scene.say(
			"Cada mesa tiene su QR único listo para imprimir: el cliente escanea, ve tu carta y el pedido cae directo a la comanda.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /QR de mesas/i }, "Abrir QR de mesas");
				await scene.hover({ role: "button", name: /Imprimir todos/i }, { dwell: 500, label: "Imprimir QR" });
				await scene.hover({ role: "button", name: "Cambiar código" }, { dwell: 500, label: "Regenerar código" });
				await scene.pause(1200);
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver a Salón");
			},
		);

		// 7. Reportes gastronómicos
		await scene.say(
			"Los reportes gastronómicos te muestran ventas de salón, ticket por cubierto, rotación y rendimiento por mozo, mesa y franja horaria.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Reportes/i }, "Abrir Reportes Salón");
				await scene.pause(700);
				await scene.scroll({ by: 380 }, { duration: 1000 });
				await scene.pause(1400);
				await scene.scroll({ by: -380 }, { duration: 600 });
				await clickNavAndClean(scene, { role: "link", name: /← Salón/i }, "Volver a Salón");
			},
		);

		// 8. Editor de plano
		await scene.say(
			"Y con el Editor de plano visual creás ambientes, sumás mesas redondas, cuadradas o rectangulares y las arrastrás con autoguardado.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: /Editar plano/i }, "Abrir Editor de plano");
				await scene.pause(600);
				await scene.hover({ role: "button", name: "Redonda" }, { dwell: 350 });
				await scene.hover({ role: "button", name: "Cuadrada" }, { dwell: 350 });
				const mesa2 = scene.page.locator('#salon-svg g.salon-table[data-id="2"]').first();
				if (await mesa2.isVisible().catch(() => false)) {
					await scene.drag(mesa2, { dx: 45, dy: 35 }, { duration: 850, label: "Mover Mesa 2" });
					await scene.pause(1200);
				}
			},
		);

		// Return to Salón -> Inicio to restore top nav
		await scene.say("Volvemos al salón y con Inicio recuperamos la barra superior completa.", async () => {
			await clickNavAndClean(scene, { role: "link", name: "Ver salón" }, "Ver salón");
			await scene.pause(600);
			await clickNavAndClean(scene, { role: "link", name: /← Inicio/i }, "Volver a Inicio");
			await dismissOverlays(scene.page);
			await scene.pause(600);
		});
	},
});
