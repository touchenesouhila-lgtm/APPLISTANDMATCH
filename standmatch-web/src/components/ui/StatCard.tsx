interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray';
}

const colorMap = {
  blue:   { bg: 'bg-blue-50',   text: 'text-blue-700',   val: 'text-blue-900' },
  green:  { bg: 'bg-green-50',  text: 'text-green-700',  val: 'text-green-900' },
  yellow: { bg: 'bg-yellow-50', text: 'text-yellow-700', val: 'text-yellow-900' },
  red:    { bg: 'bg-red-50',    text: 'text-red-700',    val: 'text-red-900' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-700', val: 'text-purple-900' },
  gray:   { bg: 'bg-gray-50',   text: 'text-gray-600',   val: 'text-gray-900' },
};

export function StatCard({ label, value, sub, color = 'gray' }: StatCardProps) {
  const c = colorMap[color];
  return (
    <div className={`${c.bg} rounded-xl p-5 border border-gray-100`}>
      <p className={`text-sm font-medium ${c.text}`}>{label}</p>
      <p className={`text-3xl font-bold mt-1 ${c.val}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}
