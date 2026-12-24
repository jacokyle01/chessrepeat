import './BeckonLine.css';

/**
 * A short blue line that runs laps around the edge of the button it's put in,
 * marking that button as the next thing to press. The button must be
 * positioned.
 */
const BeckonLine = () => (
  <svg className="beckon-line" aria-hidden="true">
    <rect pathLength={100} />
  </svg>
);

export default BeckonLine;
