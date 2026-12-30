const ITEMS = [
  "Design intelligence",
  "Visual storytelling",
  "Video direction",
  "Typography & composition",
  "Code craftsmanship",
  "Creative problem solving",
];

export function Ticker() {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker__track">
        {[0, 1].map((group) => (
          <div className="ticker__group" key={group}>
            {ITEMS.map((item) => (
              <span key={item}>
                {item}
                <i>✦</i>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
