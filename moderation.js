// Filtra insultos e termos preconceituosos antes de aceitar nomes de jogador.
(() => {
  const prohibitedTerms = [
  'arrombada', 'arrombadas', 'arrombado', 'arrombados', 'babaca', 'babacas',
  'bicha', 'bichas', 'bixa', 'bixas', 'boiola', 'boiolas', 'bosta', 'bostao',
  'bostona', 'bostinha', 'buceta', 'bucetao', 'bucetuda', 'burra', 'burras',
  'burro', 'burros', 'cabrao', 'cabraos', 'cacete', 'cagada', 'cagado', 'cagar',
  'canalha', 'canalhas', 'caralho', 'caralhada', 'caralhudo', 'caralhuda',
  'corna', 'cornas', 'cornuda', 'cornudo', 'cuzada', 'cuzinho', 'cuzao', 'cuzona',
  'desgracada', 'desgracadas', 'desgracado', 'desgracados', 'escrota', 'escrotas',
  'escroto', 'escrotos', 'fdp', 'filhadaputa', 'filhodaputa', 'fodase', 'fode',
  'fodeu', 'foder', 'foda', 'fodida', 'fodido', 'fodendo', 'fudendo', 'fudida',
  'fudido', 'homofobico', 'idiota', 'idiotas', 'imbecil', 'imprestavel', 'inutil',
  'maconheiro', 'merda', 'merdas', 'merdinha', 'mongoloide', 'mongoloides',
  'nazista', 'nazistas', 'otaria', 'otarias', 'otario', 'otarios', 'piranha',
  'piranhas', 'piriguete', 'porra', 'porras', 'pqp', 'puta', 'putas', 'putaria',
  'putinha', 'puto', 'putos', 'racista', 'racistas', 'retardada', 'retardadas',
  'retardado', 'retardados', 'safada', 'safadas', 'safado', 'safados', 'sapatona',
  'sapatao', 'vadia', 'vadias', 'vagabunda', 'vagabundas', 'vagabundo',
  'vagabundos', 'vaisefoder', 'vaisefuder', 'vaitomanocu', 'verme', 'vermes',
  'viado', 'viados', 'viadinho', 'viadinha', 'vsf', 'vtnc', 'xenofobo', 'xenofobos',
  ];
  window.J3PDProhibitedTerms = Object.freeze(prohibitedTerms.slice());
  const characterMap = { '0': 'o', '1': 'i', '2': 'z', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's' };

  window.J3PDTextIsAllowed = value => {
    const words = String(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
      .replace(/[0123456789@$]/g, character => characterMap[character])
      .replace(/(.)\1+/g, '$1')
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    return !prohibitedTerms.some(term => {
      const normalizedTerm = term.replace(/(.)\1+/g, '$1');
      for (let start = 0; start < words.length; start++) {
        let candidate = '';
        for (let end = start; end < words.length && candidate.length <= normalizedTerm.length; end++) {
          candidate += words[end];
          if (candidate === normalizedTerm) return true;
        }
      }
      return false;
    });
  };
})();
