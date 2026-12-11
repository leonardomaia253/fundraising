export default function formatCurrency(value) {
    const amount = Number(value);
    return (Number.isFinite(amount) ? amount : 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}
