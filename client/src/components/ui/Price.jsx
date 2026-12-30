import { useCurrency } from '../../context/CurrencyContext.jsx';

export default function Price({ amount, currency = 'EUR', className = '', suffix }) {
  const { format } = useCurrency();
  return (
    <span className={className} title={`Price in ${currency}`}>
      {format(amount, currency)}
      {suffix && <span className="font-sans text-sm font-normal text-muted">{suffix}</span>}
    </span>
  );
}
