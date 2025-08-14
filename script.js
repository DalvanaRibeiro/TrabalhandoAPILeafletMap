
// Funciona com Leaflet (mapas) + Nominatim (geocodificação)

// Seletores
const inputEndereco = document.getElementById("endereco");
const btnBuscar = document.getElementById("btnBuscar");
const resultado = document.getElementById("resultado");

const modal = document.getElementById("modal");
const btnFechar = document.getElementById("btnFechar");
const btnConfirmar = document.getElementById("btnConfirmar");

const mapDiv = document.getElementById("map");

// Estado
let mapa = null;
let marcador = null;
let ultimaCoordenada = null;
let ultimoEnderecoFormatado = "";

// Abre/fecha modal
function abrirModal() {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
}

function fecharModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

// Inicializa o mapa (somente uma vez)
function initMapa(lat, lon) {
  if (!mapa) {
    mapa = L.map(mapDiv).setView([lat, lon], 16);

    // Camada de tiles do OpenStreetMap
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);

    // Clique no mapa move o marcador
    mapa.on("click", (e) => {
      const { lat, lng } = e.latlng; // latitude longitude
      posicionarMarcador(lat, lng);
    });
  } else {
    mapa.setView([lat, lon], 16);
  }

  // Ajusta tamanho quando o modal abre
  setTimeout(() => {
    mapa.invalidateSize();
  }, 120);

  posicionarMarcador(lat, lon);
}

// Cria ou move o marcador
function posicionarMarcador(lat, lon) {
  ultimaCoordenada = { lat, lon };

  if (!marcador) {
    marcador = L.marker([lat, lon], { draggable: true }).addTo(mapa);

    // Ao arrastar o marcador, atualiza a última coordenada
    marcador.on("moveend", (e) => {
      const { lat, lng } = e.target.getLatLng();
      ultimaCoordenada = { lat, lon: lng };
    });
  } else {
    marcador.setLatLng([lat, lon]);
  }
}

// Geocodifica com Nominatim (gratuito)
async function geocodificar(endereco) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", endereco);
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "1");

  
  // O navegador já envia o Referer automaticamente.
  const resp = await fetch(url.toString(), {
    headers: {
 
    },
  });

  if (!resp.ok) throw new Error("Falha na geocodificação");

  const dados = await resp.json();
  if (!dados || dados.length === 0) {
    throw new Error("Endereço não encontrado. Tente ser mais específico.");
  }

  const item = dados[0];
  return {
    lat: parseFloat(item.lat),
    lon: parseFloat(item.lon),
    displayName: item.display_name,
  };
}

// Eventos
btnBuscar.addEventListener("click", async () => {
  const texto = (inputEndereco.value || "").trim();
  if (!texto) {
    resultado.textContent = "Por favor, digite um endereço.";
    return;
  }

  resultado.textContent = "Buscando localização…";

  try {
    const { lat, lon, displayName } = await geocodificar(texto);
    ultimoEnderecoFormatado = displayName;

    abrirModal();
    initMapa(lat, lon);

    resultado.innerHTML =
      `Endereço encontrado: <strong>${displayName}</strong><br>` +
      `Ajuste o marcador no mapa e clique em <em>Confirmar Endereço</em>.`;
  } catch (err) {
    console.error(err);
    resultado.textContent = err.message || "Erro ao buscar o endereço.";
  }
});

// Enter no input também busca
inputEndereco.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    btnBuscar.click();
  }
});

// Botão fechar modal
btnFechar.addEventListener("click", () => {
  fecharModal();
});

// Confirmar endereço (retorna dados selecionados)
btnConfirmar.addEventListener("click", () => {
  if (!ultimaCoordenada) return;

  const { lat, lon } = ultimaCoordenada;

  // Exemplo: “confirmação” — aqui vocês poderiam trabalhar com o Backend
  resultado.innerHTML =
    `✅ <strong>Endereço confirmado!</strong><br>` +
    `Endereço: <em>${ultimoEnderecoFormatado || "(sem formatação)"}</em><br>` +
    `Coordenadas: <code>${lat.toFixed(6)}, ${lon.toFixed(6)}</code>`;

  fecharModal();
});
