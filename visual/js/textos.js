// Farol Widget: as frases que aparecem na barrinha e no painel, todas num lugar só.
const FRASES = {
  mar: {
    uma: 'ancorada no cais', varias: 'ancoradas no cais',
    nota: 'As sessões ficam ancoradas e seguem de onde pararam.',
    segure: 'Segure até a luz encher'
  },
  campo: {
    uma: 'deitada na sombra do ipê', varias: 'deitadas na sombra do ipê',
    nota: 'As capivaras descansam, e as sessões seguem de onde pararam.',
    segure: 'Segure até a luz encher'
  },
  motor: {
    uma: 'com o anel parado', varias: 'com os anéis parados',
    nota: 'Os anéis param, e as sessões seguem de onde pararam.',
    segure: 'Segure até o anel encaixar'
  }
};
const NOMES = { mar: 'Mar', campo: 'Campo', motor: 'Motor' };

const EXTENSO = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const quantas = (n) => EXTENSO[n] || String(n);
const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// nome comprido termina em reticências
const curto = (s, n) => { s = limpa(s).replace(/\s+/g, ' ').trim(); return [...s].length > n ? [...s].slice(0, n - 1).join('').trimEnd() + '…' : s; };

// letras invisíveis e que invertem o texto poderiam esconder parte de um comando: aparecem como um losango
const limpa = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g, '\uFFFD');

// há quanto tempo: "agora", "há 12 s", "há 5 min", "há 1h05"
const tempo = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  if (s < 60) return s + ' s';
  if (m < 60) return m + ' min';
  if (m < 1440) return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
  const d = Math.floor(m / 1440); return d + (d > 1 ? ' dias' : ' dia');
};
const faz = (ms) => (ms < 3000 ? 'agora' : 'há ' + tempo(ms));

// quando o limite volta: "às 14h20", "amanhã às 9h", "na segunda"
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const noDia = (d) => (d === 0 || d === 6 ? 'no ' : 'na ') + DIAS[d];
const relogio = (d) => d.getHours() + 'h' + (d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : '');
const asHoras = (d) => (d.getHours() === 0 && !d.getMinutes() ? 'à meia-noite' : (d.getHours() < 2 ? 'à ' : 'às ') + relogio(d));
const emDias = (d, agora) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())) / 864e5);
// jeito: 'zera' (no cartão, ao lado do desenho), 'volta' (no cartão do limite) ou 'curto' (na barrinha fechada)
function quando(ms, jeito, agora = new Date()) {
  if (!ms) return jeito === 'zera' ? '' : jeito === 'volta' ? 'Volta em breve' : 'Limite acabou';
  const d = new Date(ms), n = emDias(d, agora), longe = 'dia ' + d.getDate() + (d.getMonth() === agora.getMonth() ? '' : '/' + (d.getMonth() + 1));
  if (jeito === 'zera') return 'zera ' + (n <= 0 ? asHoras(d) : n === 1 ? 'amanhã ' + asHoras(d) : n < 7 ? noDia(d.getDay()) : longe);
  if (jeito === 'volta') return 'Volta ' + (n <= 0 ? asHoras(d) : n === 1 ? 'amanhã, ' + asHoras(d) : (n < 7 ? noDia(d.getDay()) : longe) + ', ' + asHoras(d));
  return 'Volta ' + (n <= 0 ? asHoras(d) : (n === 1 ? 'amanhã' : n < 7 ? DIAS[d.getDay()] : longe) + ', ' + relogio(d));
}

// 61.6 vira 62, e só chega a 100 quando acabou de verdade
const porcento = (v) => (v >= 100 ? 100 : Math.min(99, Math.round(Math.max(0, v))));
