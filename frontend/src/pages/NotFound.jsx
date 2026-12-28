import { Link } from "react-router-dom";

export default function NotFound() {
  return <main className="app-state">
    <p>404 · CHATTOGRAM FORUM, SUST</p>
    <h1>We could not find that page</h1>
    <p>Explore the Forum, meet our members, or contact the committee for help.</p>
    <div><Link to="/">Go to homepage</Link><Link to="/contact">Contact us</Link></div>
  </main>;
}
