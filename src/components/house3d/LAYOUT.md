# Nova House · Orbit | Plano y recorrido 3D, revisión 6

**Base del modelo · 12 dic 2026.** La entrada, el eje de los ventanales y la vuelta por la cocina siguen el recorrido de la oficina de 2021. Las fotos actuales de Nova fijan la distribución de los puestos, el mobiliario y la marca. Se amplían el coworking hacia la derecha y el comedor en profundidad para que quepan los 54 círculos. La cámara descubre esa ampliación al elevarse.

**Revisión 6 · 13 dic 2026.** La planta no cambia. Cambian la densidad, el fondo, la calle, los muñecos y el orden de la cámara:

- **Menos gente y menos mesas.** Quedan 40 mesas de las 54: las dos columnas junto al pasillo conservan sus ocho filas y el ala derecha una fila de cada dos. Solo 22 círculos están presentes (`today` en [plan.ts](plan.ts)); las demás mesas quedan vacías. Con el miembro de ensayo se ven 72 personas: 62 sentadas, 9 de pie en tres grupos y el invitado.
- **Fondo.** Milan tiene la televisión con NOVA en la pared del fondo de la sala (x = 6,5), pintada en un blanco frío que se distingue del gris cálido del suelo (`paint` en [building.ts](building.ts)); es el único logo de esa zona: el mueble del pasillo lleva tres láminas. Las cabinas se llaman B1 y B2, sin ciudad. Un tabique macizo en d = 40,8 separa Milan del comedor, y el anillo de la mesa vecina del comedor se corta en ese tabique: no asoma en el suelo de la sala. Los pilares son de hormigón visto, como en las fotos de la oficina.
- **Invitado y asiento libre.** El asiento libre es la esquina de Milan más cercana a la cámara, abajo a la derecha en el panel (`guestSpot` en [plan.ts](plan.ts)): un anillo discontinuo ámbar en el suelo con la etiqueta «Asiento libre» encima. El invitado no está en la casa hasta que se le invita; entonces entra desde el pasillo por esa esquina (el cristal no se dibuja en la vista de mesa), da tres o cuatro pasos, se gira hacia la mesa y saluda, y el círculo le mira y le devuelve el saludo: unos dos segundos (`entrance` en [Scene.tsx](Scene.tsx)). Su nombre le acompaña mientras entra y la flecha discontinua hacia el miembro aparece cuando se detiene. Si ya estaba invitado al cargar la página, simplemente está ahí.
- **Calle.** Calle de Olite según las capturas de Street View: planta baja blanca con pavés, banda oscura con NOVA sobre la puerta, hoja acristalada, balcón corrido verde, cuatro plantas de ladrillo con persianas, tapia con árboles a la izquierda, portal de madera a la derecha y coches en la línea verde. Está en [street.ts](street.ts).
- **Muñecos.** Cuerpo sencillo de trece piezas en [figures.ts](figures.ts): el paso sale de la distancia recorrida, con talón, apoyo y despegue, así que los pies no patinan.
- **Cámara.** Casa entera, vuelo a la calle, tercera persona. Ver «Recorrido previsto».

## Planta de la demo

En este esquema se entra desde abajo. En la lámina panorámica se entra desde la izquierda. Las dos vistas mantienen el muro verde a la derecha del personaje y la televisión a su izquierda.

```text
 d (m)                      FONDO
 46,0         +--------------+------------+-------------+
              | R1 Lisboa    | B1 B2 P NV | R2 Milan    |
              |    C02       :    .       :             |
 43,3         |                   +----------> C38      |
              |              :    ^       :             |
 40,8         +--+-----------+    ^       +-------------+-------------------------+
                 |     C07        ^    o  #   C54         C21        C22   B    K |
 38,1            |   ESTAR        ^    +------->----------->----------->---+    K |
                 |                ^       :    COMEDOR                     |    K |
 36,6            |     C41        ^       :   C15         C53        C19   |  o K |
 35,2            |                ^       /   +--------CRISTAL--------+    |    K |
                 |                ^     /    / <------ SERVICIOS ---------+ F o K |
 33,6            | ESTANTERIA     ^   <-/  +-------------------------------------+
                 W         o      ^          C32                              |
 30,4            W     C26        ^    P   C51      C14    :   C40     C52   #
 27,2            W     C50        ^        C24      C39        C12     C30   #
 24,0            W     C25        ^    P   C48      C04    :   C29     C49   #
 20,8            W     C47        ^        C20      C36    :   C09     C28   #
   CALLE         W                ^                        +-----    --------+
 17,6            W     C16        ^    P   C45      C11        C46     C03   |
 14,4            W     C44        ^        C23      C42        C18     C35   |
 11,2            W     C34        ^    P   C37      C08        C27     C17   |
  8,0            W     C01        ^        C10      C33        C13     C43   |
  6,4  +--TV--WWWP                ^          +-------------------------------+
       #  C06               o     ^    P C05 |
       W       o                  ^          G
       #   SALON    C31     Luis  ^     NOVA G
       W            CHILL         ^  Chester G
  0,0  +---paves------paves----+ PUERTA +--W-+
                                ENTRADA
```

`W` cristal exterior · `#` ladrillo · `G` pared vegetal · `P` pilar · `:` vidrio interior · `K` cocina · `F` neveras · `B` barra · `NV` mueble NOVA · `o` conversación de pie · `^` avance hacia el fondo. Los códigos de círculo identifican lugares de reunión. La ruta principal llega hasta Milan. La secundaria atraviesa el comedor desde la puerta de cristal, gira por la cocina y vuelve junto a C32.

## Dónde están los 200 miembros

Recuento del 12 dic con `GET /api/house` y `newcomer.joined = false`. La lámina asigna una vez cada ID y conserva la posición de C06, C01, C37, C44, C02 y C38 respecto al recorrido anterior. Los tamaños, estados y ocupantes se leen del endpoint.

| Zona | Círculos | Sentados | Plazas libres | Plazas |
|---|---:|---:|---:|---:|
| Salón, palés y mesa redonda tras el césped | 3 | 8 | 1 | 9 |
| Zona central y ala derecha | 40 | 138 | 22 | 160 |
| Estar del fondo, mesa del tabique y seis del comedor | 9 | 25 | 4 | 29 |
| Dos salas laterales del fondo | 2 | 7 | 1 | 8 |
| **Total inicial** | **54** | **178** | **28** | **206** |

- Hay 26 círculos completos y 28 abiertos. Cada círculo abierto tiene una silla adicional. Conservar los dos estados de la vista 2D.
- Los 22 miembros de `unplaced` esperan en grupos pequeños, ocho en los laterales del vestíbulo, tres junto a la estantería, tres al lado del mostrador de ladrillo y ocho en el café. Luis está aparte, en `(-1.57, 2.00)`. Son 201 personas con el invitado antes de la entrevista y 202 al entrar el presentador.
- Densidad final (revisión 6): la tabla describe los datos, no lo que se dibuja. Se dibujan 40 mesas y solo los 22 círculos de `today`, más nueve personas de pie de `unplaced`.

## Qué aporta el recorrido de 2021

Los 116 fotogramas del recorrido de la oficina anterior (`design-office-photos/video-2021-walkthrough/WALKTHROUGH.md`) permiten seguir los giros en ambos sentidos. La planta conserva estas relaciones espaciales. La escala de los tramos y la posición exacta de cada puerta se han estimado.

| Fotogramas | Traducción al plano |
|---|---|
| 005–018 y 108–115 | Fachada blanca con pavés en el giro. Paño acristalado y hoja oscura bajo el montante. Al cruzar se abre la vista al ladrillo y a tres ventanas del salón. Al girar a la derecha aparece la pared verde. |
| 019–042 y 089–107 | Los ventanales y pilares acompañan el pasillo. A la derecha hay un retranqueo para sentarse y, más adelante, vidrio negro con zócalo blanco. Mantener las mesas abiertas de las fotos de Nova. Colocar la estantería y el extintor al terminar las ventanas. |
| 043–067 | La circulación se ensancha entre el estar y un mostrador de madera sobre ladrillo. El estar queda abierto antes de la sala izquierda. Al fondo mandan las fotos 09 y 15 de Nova con las dos cabinas juntas a la izquierda del pilar y el mueble blanco a la derecha. |
| 068–088 | Se entra al comedor por la puerta acristalada junto al mostrador. Pasadas las mesas aparecen la barra, la cocina, la nevera doble y el rótulo SALIDA. El pavimento geométrico del paso de servicios devuelve al coworking. La diagonal que conecta con C32 y el tamaño de ese paso son aproximados. |

Se omiten los rótulos, la cronología y el mobiliario antiguo que sustituyó Nova. Los fotogramas son referencias internas.

## Qué se conserva de la oficina

Las referencias locales se numeran según SOURCES.md (`design-office-photos/SOURCES.md`). Las referencias F01–F10 proceden de la carpeta de Alonso *The Nova House (Madrid) | Referencias 3D Fable-Astra*, serie «01 Fotos del espacio». La guía, el inventario y los originales se mantienen fuera del repositorio. No se incorporan las fotos al producto.

| Vista | Detalles que deben coincidir |
|---|---|
| Calle y puerta · 07, 11 | Carpintería oscura, símbolo teal en el vidrio y en el montante, SALIDA verde, ventana normal junto al Chester y pavés con colgantes negros al otro lado. El alzado desplegado muestra el conjunto desde dentro. Al cruzar desde la calle el césped queda a mano derecha. |
| Muro · 04, 07, 11, F07, F10 | Follaje irregular en varios verdes hasta el techo. Triángulo de dos tonos con corte diagonal curvo, NOVA blanco en mayúsculas. Recrear como vector o geometría. La foto 11 fija la proporción. F10 muestra la butaca, la mesita de alambre, la alfombra y la mesa redonda al terminar el muro. |
| Salón · 02, 06, 12–14, 21, F05, F06, F08, F09 | Ladrillo rojo, lámparas negras, sofá azul sobre patas de madera, cuero marrón, sofá gris y palés. Paño blanco con TV y ventana exterior, pilar con extintor y giro del acristalamiento hacia las mesas. Detrás de la TV queda la calle. Prolongar el vacío exterior a lo largo de los ventanales. |
| Pasillo · 01, 03, 05, 09, 10, 15, 16, F01–F04 | Hormigón gris pulido con juntas, pilares vistos, conductos plateados, focos sobre carriles negros. Mesas blancas enfrentadas con monitores negros y sillas de malla a ambos lados. En contravista se ve el pavés. |
| Tabique y cocina · 08, 19, 20, 22, 23 | Mesa C32 junto al tabique, acceso en diagonal a la derecha, cafetera, azulejo blanco, nevera doble y estante. Repetir madera de roble, sillas amarillas, ladrillo y vidrio de perfilería negra en el ala ampliada. |
| Fondo · 09, 15, 17, 18, F01 | Dos cabinas blancas contra la pared, rótulo B1 London y tiradores de madera (en la demo, B1 y B2 sin ciudad). Una sala a cada lado. R2 Milan con vidrio negro, mesa oscura, pantalla lateral y sillas de malla. La posición derecha de Milan, R1 Lisboa y B2 son propuestas. |

Los tonos del alzado son aproximados a las fotos. No se dispone del vector oficial ni de muestras de material calibradas. Para la comprobación visual en fase B, usar 07 para la puerta, 11 para la marca, F08 para el giro de la TV, F01 y F04 para el pasillo y 18 para Milan.

## Medidas para modelar

La superficie de 135,2 m² indicada para part9 (`design-office-photos/site/catastro-footprint-local-m.geojson`) queda como referencia de escala. El GML de la Dirección General del Catastro corresponde a la parcela completa. La nueva huella es una ampliación ficticia de **933,76 m²** para la demo. Se replican tramos de mesas y ventanas con muebles a escala humana.

Origen en el umbral. `x` positivo a la derecha al entrar y `d` hacia el fondo, en metros. En Three.js usar `(x, altura, -d)`. Vértices sucesivos del suelo en `(x, d)` con punto decimal.

```text
(-11, 0)    (4.4, 0)     (4.4, 6.4)   (17, 6.4)     (17, 33.6)
(18.5, 33.6) (18.5, 40.8) (6.5, 40.8)  (6.5, 46)     (-6.5, 46)
(-6.5, 40.8) (-5, 40.8)   (-5, 6.4)    (-11, 6.4)
```

- **Escala.** Altura de techo 3,50 m, unas dos personas de pie en 07 y 11. Hueco de puerta 2,04 m, hoja de 2,10 m de altura y montante de 0,65 m. Césped de 3,94 m de largo. Marca de unos 1,40 m de ancho, centrada a 1,65 m del suelo. Mesa de 0,75 m de alto y silla de 0,45 m de asiento según 10 y 16. Pilares de 0,34 m de sección, separados 6,40 m a lo largo de la nave.
- **Entrada.** C06 en (-8.32, 3.55), C31 en (-4.42, 2.40) y C05 en (2.75, 5.05). La TV y el cristal están en d = 6,40, entre x = -11 y -5. El ala nueva empieza al rebasar el muro verde, fuera de la primera vista desde la calle.
- **Zona central.** Ocho filas con d = 8,0 + 3,2 × i para i de 0 a 7. Leer el esquema de abajo arriba. Las cinco columnas tienen x = -3, 3, 7, 11 y 15. Mesas blancas de 2,08 × 1,08 m. En la última columna las cuatro primeras mesas son redondas. En las dos columnas derechas las cuatro últimas filas llevan mesas de roble de 1,82 × 1,08 m detrás de una mampara con huecos de paso. En x = 5, separar visualmente el ala nueva con jardineras bajas interrumpidas cada módulo. El último tramo lleva vidrio sobre zócalo entre d = 26,5 y 31,1. Los puestos del pasillo quedan abiertos a ambos lados.
- **Estar del fondo.** La estantería empieza en d = 32,16. C41 en (-3, 35.6) reúne un sofá azul, dos butacas y un asiento libre en la cabecera. C07 en (-3, 39) ocupa la mesa redonda antes de la sala acristalada.
- **Comedor y cocina.** C32 en (4.20, 32.96), al pie del tabique. La diagonal abre entre (2.72, 33.98) y (1.85, 34.85). El otro acceso corta la mampara de x = 1,50 entre d = 37,28 y 38,92. Hay dos hileras de roble en d = 36,55 y 39,65 con x = 3,85 / 7 / 10,15. Mantener el paso entre las hileras en d = 38,10. La barra empieza en x = 12 y el frente de cocina en x = 17,40. Pasar junto a la nevera en x = 11,42 y volver por d = 34,43 hasta la diagonal.
- **Salas.** Desde d = 40,8, con C02 en (-4.18, 43.32) y C38 en (4.18, 43.32). Puertas laterales en x = ±2,15 entre d = 42,59 y 44,05. Cabinas de 1,16 × 1,23 × 2,15 m al fondo, según 17, con centros en x = -1,60 y -0,39. Dejar libre la vista desde el pasillo.

## Muñecos y actividad para la fase C

Desde la revisión 6 el muñeco es más simple: cabeza de bloque redondeado con la cara modelada, torso, brazos y piernas de dos tramos, y pies. La referencia es un equipo de fundadoras y fundadores de veintitantos en un hackatón de Madrid. Figuras de juguete de acabado mate, cabeza de un tercio de la altura, pelo con volumen, ojos de punto, cejas móviles, zapatillas grandes y manos simplificadas. Construir con primitivas de Three.js y mantener la apariencia de cada persona estable por ID. La ilustración sirve como guía de estilo.

- Alternar sudaderas oliva y crema, camisetas por capas, cazadoras cortas granate, vaqueros anchos y pantalones cargo. Cordón verde azulado y acreditación clara como detalle compartido. Variar peinados, tonos de piel, gafas, barba y accesorios entre chicas y chicos. Las siluetas y las prendas deben distinguirse desde arriba.
- En la entrada, una persona saluda y otra levanta el pulgar al pasar. En las mesas, una compañera señala el portátil mientras otra persona se gira para escuchar. Cerca de la cocina, alguien sostiene una taza y conversa junto a la barra. Alternar pausas y gestos por grupo para que la oficina tenga ritmos distintos.
- Al entrar el presentador, los cuatro miembros de C38 orientan la mirada hacia la puerta y uno le invita a sentarse. Mantener al resto en segundo plano, con gestos pequeños y sin tapar la silla libre.

## Recorrido previsto

La llegada dura unos 20 segundos y la cámara sigue una sola curva, sin cortes. Los tiempos están al principio de [Scene.tsx](Scene.tsx).

1. **La casa entera** (2,3 s). Vista isométrica de la oficina sola, sin techo ni calle, con el recuento de miembros y círculos.
2. **Vuelo a la calle** (3,2 s). La cámara sale por encima de la calle de Olite y baja hasta la acera. La calle y el bloque aparecen al empezar el vuelo; el techo se cierra cuando la cámara ya está abajo.
3. **Tercera persona.** Detrás del miembro por la acera, la hoja derecha de la puerta (x = 0,5) y el salón. Se gira hacia el muro verde y mira el logo 1,2 s, con la cabeza y los hombros del miembro en cuadro.
4. **Pasillo** (4,6 s). La cámara vuela por el eje hasta el fondo, bajo los conductos. El miembro no recorre los 43 m en pantalla: reaparece al lado de la cámara, fuera de cuadro, y entra andando.
5. **Milan.** Desde el otro lado del pasillo se le ve entrar, sentarse en la silla girada hacia la puerta y rodar hasta la mesa. El círculo levanta la vista y saluda. La cámara sube a la vista de la mesa, donde descansa el panel.
6. **Al panel.** El 3D pasa de pantalla completa a su marco en 0,9 s (al instante con «reducir movimiento»). La imagen siempre llena el marco, recortada por el centro; los nombres y las flechas aparecen cuando el marco está en su sitio, y la cámara se aleja con suavidad hasta encuadrar la mesa. En un marco alto la vista apunta más abajo, para no asomar por encima del muro de ladrillo.

Sonido: solo los pasos mientras el miembro está en cuadro, más el aire del vuelo, la puerta, la silla y el acorde de bienvenida. No hay murmullo de oficina: se probó y Mario lo quitó. Solo suena si antes hubo un clic en la página (el de «Skip the interview» o el de empezar la entrevista).

**Ensayo.** La escena vive dentro de `/dashboard`. La llegada se reproduce una vez tras la entrevista y después la cámara descansa sobre la mesa del miembro. Para verla de nuevo: «Skip the interview» en la sala de espera (Admin › Settings › Rehearsal). En desarrollo, `window.__t = 12` en la consola detiene la llegada en ese segundo. Los ajustes de aspecto del presentador están en [presenter.ts](presenter.ts).
