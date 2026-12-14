import { useCurrency } from '../../context/CurrencyContext.jsx';

export default function Price({ amount, currency = 'TND', className = '', suffix }) {
  const { format } = useCurrency();
  return (
    <span className={className} title={`السعر بالدينار التونسي (${currency})`}>
      {format(amount)}
      {suffix && <span className="font-sans text-sm font-normal text-muted">{suffix}</span>}
    </span>
  );
}
