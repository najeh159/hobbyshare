import { useCurrency } from '../../context/CurrencyContext.jsx';

export default function Price({ amount, currency = 'EUR', className = '', suffix, showConverted = true }) {
  const { format, isConverted } = useCurrency();
  const converted = showConverted && isConverted(currency);
  return (
    <span
      className={className}
      title={converted ? `Listed in ${currency}. Converted at indicative rates.` : undefined}
    >
      {converted ? '≈ ' : ''}
      {format(amount, currency)}
      {suffix && <span className="font-sans text-sm font-normal text-muted">{suffix}</span>}
    </span>
  );
}
