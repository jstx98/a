# Guía: GitHub + Cloudflare Pages (paso a paso)

## 1. Repositorio en GitHub (lo hace UN integrante)
1. Cree una cuenta en github.com (si no tiene) y pulse **New repository**.
2. Nombre: `netcad-elqui-grupoN` · Public · marque **Add a README** solo si NO sube este README (si sube esta carpeta, déjelo sin marcar).
3. En **Settings → Collaborators** agregue a los otros dos integrantes.

## 2. Subir el proyecto (con commits de TODOS)
Instale Git (git-scm.com). En una terminal, dentro de la carpeta del proyecto:

```bash
git init
git branch -M main
git config user.name "Nombre Integrante 1"
git config user.email "correo-de-github-1@ejemplo.cl"
git add .
git commit -m "Versión inicial de la herramienta NetCAD Elqui"
git remote add origin https://github.com/USUARIO/netcad-elqui-grupoN.git
git push -u origin main
```

La pauta pide **historial con aportes de todos**. Reparta trabajo real y que cada uno haga sus propios commits desde su computador:

```bash
git clone https://github.com/USUARIO/netcad-elqui-grupoN.git
cd netcad-elqui-grupoN
# ... editar (ej.: ajustar precios con cotizaciones reales en js/datos.js) ...
git add .
git commit -m "Actualiza precios con cotizaciones de Sodimac y PC Factory"
git push
```
Ideas de aportes por integrante: (1) plano, rutas y verificación de 90 m; (2) racks, conexionado y cubicación; (3) presupuesto con cotizaciones, Gantt, riesgos y README.

## 3. Cloudflare Pages
1. Cree cuenta gratuita en dash.cloudflare.com.
2. **Workers & Pages → Create → Pages → Connect to Git** y autorice GitHub.
3. Elija el repositorio. Configuración:
   - Framework preset: **None**
   - Build command: *(vacío)*
   - Build output directory: **/** (o `.`)
4. **Save and Deploy**. Obtendrá una URL `https://NOMBRE.pages.dev`: ese es el enlace público.
5. Cada `git push` a `main` vuelve a desplegar automáticamente.
6. Pegue la URL en `README.md`, haga commit y push.

## 4. Antes de la entrega
- Reemplace los precios "referenciales" por cotizaciones reales (pestaña Presupuesto → columna Fuente; o edite `js/datos.js`).
- Complete nombres, asignatura y docente en la pestaña Informe.
- Arme la carta Gantt en MS Planner/Project (CSV exportado desde la pestaña Gantt).
- Verifique que el enlace de Cloudflare abre sin errores desde otro computador.
