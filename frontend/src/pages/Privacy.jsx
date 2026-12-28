import { Link } from "react-router-dom";

export default function Privacy() {
  return <main className="mx-auto max-w-3xl px-6 py-16 text-gray-700">
    <p className="text-sm font-semibold uppercase tracking-widest text-[#477d65]">Chattogram Forum, SUST</p>
    <h1 className="mt-4 mb-8 text-4xl font-bold text-black">Your information and privacy</h1>
    <div className="space-y-8 leading-7">
      <section><h2 className="mb-2 text-xl font-semibold text-black">Membership and alumni applications</h2>
        <p>We collect the profile information you submit so the Forum can review your application and maintain its community directory. You can apply without creating an account. Pending and rejected applications are accessible only to authorized administrators.</p></section>
      <section><h2 className="mb-2 text-xl font-semibold text-black">What becomes public</h2>
        <p>After approval, your name, academic session, department, profile photograph, and other directory details you provide may appear on the website. Optional social links you provide may also appear. Your email address and phone number remain private unless you explicitly choose to display them. Please leave optional details blank if you do not want them included.</p></section>
      <section><h2 className="mb-2 text-xl font-semibold text-black">Contact messages</h2>
        <p>Messages sent through the contact form are available only in the administrator inbox. They are used to respond to your request and are never listed publicly.</p></section>
      <section><h2 className="mb-2 text-xl font-semibold text-black">Cookies and external services</h2>
        <p>The website uses essential cookies to protect form submissions and administrator sessions. The homepage remembers its introductory animation for your current browser session. Images and links hosted by other services may connect your browser to those providers. You can choose whether to follow external links.</p></section>
      <section><h2 className="mb-2 text-xl font-semibold text-black">Corrections, removal, and retention</h2>
        <p>To correct or remove your profile, change public contact visibility, or ask how long your information is retained, please <Link className="font-semibold underline" to="/contact">contact the Forum</Link>. Include enough information to identify your application, but do not send passwords or identity documents. Administrators can update or delete directory records and remove applications and contact messages when they are no longer needed.</p></section>
    </div>
  </main>;
}
