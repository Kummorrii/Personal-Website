import { pages } from '../content';

// A slanted strip slams across the screen as a visitor dives into a project
export default function CutIn({ page }) {
  const { name, what, art, accent } = pages[page];
  return (
    <div className="cut-in" style={{ '--k': accent }} aria-hidden="true">
      <div className="slash">
        <div className="still" style={{ backgroundImage: `url("${art}")` }} />
        <div className="streaks" />
        <p className="disp">{name}</p>
        <i>{what}</i>
      </div>
    </div>
  );
}
