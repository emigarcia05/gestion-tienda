/** `colgroup` con anchos en porcentaje. Lo usan tablas CFTL y de modal que ya tenían anchos `%`. */
export default function ColgroupAnchosPct({ anchos }: { anchos: readonly number[] }) {
  return (
    <colgroup>
      {anchos.map((pct, i) => (
        <col key={i} style={{ width: `${pct}%` }} />
      ))}
    </colgroup>
  );
}
