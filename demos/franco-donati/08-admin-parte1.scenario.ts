import { defineScenario } from "../../src/index.ts";
import { clickNavAndClean, SHARED_CONFIG, startCleanChapter, submitFormAndWait } from "./shared.ts";

export default defineScenario({
	...SHARED_CONFIG,
	name: "08-admin-parte1",
	async run(scene) {
		await startCleanChapter(scene, "/admin/ia");

		const backToAdmin = async () => {
			const panelBack = scene.page.getByRole("link", { name: /← Panel|← Volver al panel/i }).first();
			if (await panelBack.isVisible().catch(() => false)) {
				await clickNavAndClean(scene, panelBack, "Volver al panel Admin");
			} else {
				await clickNavAndClean(scene, { role: "link", name: "Admin", exact: true }, "Volver a Admin");
			}
		};

		// Jump straight from Max IA to Admin (strictly skipping Entrenar!)
		await scene.say(
			"Pasamos al panel Admin: Tu negocio hoy te muestra en vivo ventas, transacciones, ticket promedio con ganancia estimada y efectivo esperado en caja.",
			async () => {
				await clickNavAndClean(scene, { role: "link", name: "Admin", exact: true }, "Ir a Admin");
				await scene.pause(1600);
			},
		);

		await scene.say(
			"Tenés el ritmo de ventas por hora, el ranking de productos más vendidos, alertas automáticas y abajo reportes descargables en PDF.",
			async () => {
				await scene.scroll({ by: 520 }, { duration: 1200 });
				await scene.pause(1200);
				await scene.scroll({ by: -300 }, { duration: 800 });
				await scene.pause(500);
			},
		);

		// 1) Inventario · Stock
		await scene.say("Recorramos los diecisiete accesos rápidos del panel. Primero, Stock para filtrar el inventario al instante.", async () => {
			await clickNavAndClean(scene, 'main a[href="/products"]', "Admin 1: Stock");
			await clickNavAndClean(scene, { role: "link", name: "Bebidas", exact: true }, "Filtrar Bebidas");
			await scene.pause(1100);
			await backToAdmin();
		});

		// 2) Equipo · Empleados
		await scene.say(
			"En Empleados gestionás cuentas de cajeros y administradores, contraseñas y altas o bajas sin perder el historial.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/users"]', "Admin 2: Empleados");
				const exists = await scene.page.getByText("cajero_demo").first().isVisible().catch(() => false);
				if (!exists) {
					await scene.type({ label: "Usuario" }, "cajero_demo", { clear: true, label: "Usuario cajero_demo" });
					await scene.type({ label: "Contraseña" }, "Demo1234", { clear: true, label: "Contraseña demo" });
					await submitFormAndWait(scene, { role: "button", name: "Crear", exact: true }, "Crear empleado");
				} else {
					await scene.hover({ label: "Usuario" }, { dwell: 500 });
				}
				await scene.pause(1400);
				await backToAdmin();
			},
		);

		// 3) Actividad · Historial
		await scene.say("Historial te da acceso directo a turnos cerrados, arqueos, exportaciones CSV y reportes fiscales ARCA.", async () => {
			await clickNavAndClean(scene, 'main a[href="/admin/history"]', "Admin 3: Historial");
			await scene.pause(1500);
			await backToAdmin();
		});

		// 4) Números · Resultados
		await scene.say(
			"Estado de resultados calcula ventas netas, ganancia bruta, gastos, resultado neto, flujo de caja real y evolución de seis meses.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/resultados"]', "Admin 4: Resultados");
				await scene.pause(700);
				await scene.scroll({ by: 420 }, { duration: 1000 });
				await scene.pause(1100);
				await scene.scroll({ by: -420 }, { duration: 600 });
				const prevMonth = scene.page.locator('main a[href*="/admin/resultados?mes="]').first();
				if (await prevMonth.isVisible().catch(() => false)) {
					await clickNavAndClean(scene, prevMonth, "Probar mes anterior");
					await scene.pause(700);
				}
				await backToAdmin();
			},
		);

		// 5) Números · Gastos (REAL ACTION)
		await scene.say(
			"En Gastos controlás gastos del mes, impagos, proveedores y hasta lectura automática de facturas con Max IA. Carguemos un gasto real.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/gastos"]', "Admin 5: Gastos");
				await scene.type({ placeholder: /Alquiler/i }, "Servicio de internet", { clear: true, label: "Descripción gasto" });
				await scene.type({ placeholder: "0,00" }, "35000", { clear: true, label: "Importe $35000" });
				const catSel = scene.page.locator("main form select").first();
				if (await catSel.isVisible().catch(() => false)) {
					await scene.select(catSel, { label: /Servicios/i }, { zoom: false, label: "Categoría Servicios" }).catch(() => {});
				}
				await submitFormAndWait(scene, { role: "button", name: "Guardar gasto" }, "Guardar gasto");
				await scene.pause(1600);
				await backToAdmin();
			},
		);

		// 6) Inventario · Conteo (REAL ACTION)
		await scene.say(
			"Conteo de inventario te deja cargar lo que contaste en góndola solo donde hay diferencia, ajustando el stock con nota de auditoría.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/stock/conteo"]', "Admin 6: Conteo");
				const firstCount = scene.page.locator('input[name^="count_"]').first();
				await scene.type(firstCount, "12", { clear: true, label: "Cantidad contada" });
				await scene.scroll({ css: 'input[name="note"]' }, { duration: 1000 });
				await scene.type('input[name="note"]', "Control semanal", { clear: true, label: "Nota del conteo" });
				await submitFormAndWait(scene, { role: "button", name: "Aplicar conteo" }, "Aplicar conteo");
				await scene.pause(1500);
				await backToAdmin();
			},
		);

		// 7) Inventario · Movimientos
		await scene.say(
			"En Movimientos ves el kardex completo con cada venta, compra, merma y el conteo que recién aplicamos, filtrable por producto o fecha.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/stock/movimientos"]', "Admin 7: Movimientos");
				await scene.pause(800);
				const prodFilter = scene.page.getByRole("combobox", { name: "Producto" }).first();
				if (await prodFilter.isVisible().catch(() => false)) {
					await scene.select(prodFilter, { label: /Actimel/i }, { zoom: false, label: "Filtrar por producto" }).catch(() => {});
					const filterBtn = scene.page.getByRole("button", { name: /Filtrar/i }).first();
					if (await filterBtn.isVisible().catch(() => false)) {
						await submitFormAndWait(scene, filterBtn, "Aplicar filtro");
					}
				}
				await scene.pause(1400);
				await backToAdmin();
			},
		);

		// 8) Equipo · Roles (REAL ACTION)
		await scene.say(
			"Con Roles y permisos armás perfiles a medida, como Encargado de turno, tildando exactamente qué módulos puede ver cada empleado.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/roles"]', "Admin 8: Roles");
				const roleExists = await scene.page.getByText("Encargado de turno").first().isVisible().catch(() => false);
				if (!roleExists) {
					await scene.type({ placeholder: /Encargado de turno/i }, "Encargado de turno", { clear: true, label: "Nombre rol" });
					await scene.click({ label: /Stock y productos/i }, { zoom: false, label: "Permiso Stock" });
					await scene.click({ label: /^Promos/i }, { zoom: false, label: "Permiso Promos" });
					await scene.click({ label: /^Notas/i }, { zoom: false, label: "Permiso Notas" });
					await submitFormAndWait(scene, { role: "button", name: "Crear rol" }, "Crear rol");
				}
				await scene.scroll({ by: 360 }, { duration: 800 });
				await scene.pause(1500);
				await backToAdmin();
			},
		);

		// 9) Locales · Sucursales
		await scene.say(
			"Si tenés más de un local, Sucursales consolida ventas, compara cada sede y te permite copiar catálogo y precios sin pisar el stock ajeno.",
			async () => {
				await clickNavAndClean(scene, 'main a[href="/admin/sucursales"]', "Admin 9: Sucursales");
				await scene.pause(900);
				await scene.scroll({ by: 360 }, { duration: 900 });
				await scene.pause(1300);
				await backToAdmin();
			},
		);
	},
});
