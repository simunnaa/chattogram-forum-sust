import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";

export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return <main className="app-state" role="alert">
    <p>CHATTOGRAM FORUM, SUST</p>
    <h1>{notFound ? "Page not found" : "This page could not be opened"}</h1>
    <p>{notFound ? "The link may have changed. You can return to the community homepage." :
      "Please reload and try again. Your saved information is still on the server."}</p>
    <div><Link to="/">Return home</Link>{!notFound && <button onClick={() => window.location.reload()}>Reload page</button>}</div>
  </main>;
}
