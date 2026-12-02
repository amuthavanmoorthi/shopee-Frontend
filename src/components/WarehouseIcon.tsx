export function WarehouseIcon({size = 36}: {size?: number}) {
  return <img src={`${import.meta.env.BASE_URL}images/warehouse-3d.png`} alt="" aria-hidden="true" width={size} height={size} className="shrink-0 object-contain" style={{width:size,height:size}} decoding="async" />;
}
