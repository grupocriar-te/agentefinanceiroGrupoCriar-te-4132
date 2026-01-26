/**
 * Utilitário para parsing e formatação de valores monetários em BRL (pt-BR)
 * 
 * Formato BRL: R$ 5.000,00 (ponto como separador de milhar, vírgula como decimal)
 */

/**
 * Converte string no formato pt-BR "R$ 5.000,00" para number 5000.00
 * Também aceita valores já numéricos ou parcialmente formatados
 * 
 * @param value - String no formato BRL ou valor numérico
 * @returns number - Valor numérico (centavos se decimal)
 * 
 * @example
 * parseBRL("R$ 5.000,00") // retorna 5000
 * parseBRL("5.000,00") // retorna 5000
 * parseBRL("1.234,56") // retorna 1234.56
 * parseBRL("R$ 0,00") // retorna 0
 */
export const parseBRL = (value: string | number): number => {
  if (typeof value === 'number') {
    return value;
  }
  
  if (!value || value.trim() === '') {
    return 0;
  }
  
  // Remove "R$", espaços e caracteres não numéricos exceto ponto e vírgula
  let cleaned = value
    .replace(/R\$\s*/gi, '')  // Remove R$ e espaços após
    .replace(/\s/g, '')       // Remove espaços restantes
    .trim();
  
  // Se vazio após limpeza, retorna 0
  if (!cleaned) {
    return 0;
  }
  
  // Detecta formato brasileiro: 1.234,56 (ponto como milhar, vírgula como decimal)
  // vs formato americano: 1,234.56 (vírgula como milhar, ponto como decimal)
  
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');
  
  if (hasComma && hasDot) {
    // Formato brasileiro: 1.234,56 - ponto é milhar, vírgula é decimal
    // Remove pontos (milhares) e troca vírgula por ponto (decimal)
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (hasComma && !hasDot) {
    // Apenas vírgula: pode ser 1234,56 (decimal brasileiro)
    // Troca vírgula por ponto
    cleaned = cleaned.replace(',', '.');
  } else if (hasDot && !hasComma) {
    // Apenas ponto: pode ser 1.234 (milhar) ou 1.23 (decimal)
    // Verifica se há mais de um ponto (milhares) ou posição do ponto
    const dotCount = (cleaned.match(/\./g) || []).length;
    const lastDotIndex = cleaned.lastIndexOf('.');
    const afterDot = cleaned.substring(lastDotIndex + 1);
    
    if (dotCount > 1) {
      // Múltiplos pontos = separadores de milhar, sem decimal
      cleaned = cleaned.replace(/\./g, '');
    } else if (afterDot.length === 3 && cleaned.length > 4) {
      // Formato 1.000 (ponto como separador de milhar brasileiro sem decimais)
      cleaned = cleaned.replace('.', '');
    }
    // Caso contrário, mantém como decimal (ex: 1.5)
  }
  
  const result = parseFloat(cleaned);
  return isNaN(result) ? 0 : result;
};

/**
 * Formata number para string no formato pt-BR "R$ 5.000,00"
 * 
 * @param value - Valor numérico
 * @returns string - Formatado como moeda BRL
 * 
 * @example
 * formatBRL(5000) // retorna "R$ 5.000,00"
 * formatBRL(1234.56) // retorna "R$ 1.234,56"
 * formatBRL(0) // retorna "R$ 0,00"
 */
export const formatBRL = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

/**
 * Máscara de entrada para campos de moeda BRL
 * Transforma input em tempo real para formato R$ X.XXX,XX
 * 
 * @param value - Valor digitado (aceita qualquer string)
 * @returns string - Valor formatado como R$ X.XXX,XX
 * 
 * @example
 * maskBRL("500000") // retorna "R$ 5.000,00"
 * maskBRL("1234") // retorna "R$ 12,34"
 */
export const maskBRL = (value: string): string => {
  // Remove tudo que não é dígito
  const num = value.replace(/\D/g, '');
  
  // Converte para centavos e formata
  const formatted = (parseInt(num || '0', 10) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  
  return `R$ ${formatted}`;
};
