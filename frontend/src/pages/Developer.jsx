import { useState } from "react";
import { FaFacebookF, FaGithub, FaLinkedinIn } from "react-icons/fa";
import { HiOutlineAcademicCap, HiOutlineMail, HiOutlinePhone } from "react-icons/hi";

const portraits = import.meta.glob("../assets/developer-{one,two}.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

function portraitFor(name) {
  return Object.entries(portraits).find(([path]) => path.split("/").at(-1).split(".")[0] === `developer-${name}`)?.[1];
}

// Public demo profiles. Add only details approved for public display.
const developers = [
  {
    id: "one",
    name: "Developer One",
    initials: "D1",
    role: "Full Stack Developer",
    session: "2022–2023",
    portraitPosition: "center",
    email: "one@example.test",
  },
  {
    id: "two",
    name: "Developer Two",
    initials: "D2",
    role: "Full Stack Developer",
    session: "2022–2023",
    portraitPosition: "center",
    email: "two@example.test",
  },
];

const contactClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ecd8a4]";
const primaryContactClass = `${contactClass} bg-[#ecd8a4] px-3.5 !text-[#172d23] hover:bg-[#fff0ca]`;
const socialContactClass = `${contactClass} w-11 border border-white/25 !text-[#f8f3df] hover:bg-white/12`;

function DeveloperContacts({ developer }) {
  const { name, email, phone, linkedin, facebook, github } = developer;
  const links = [
    email && { label: "Email", href: `mailto:${email}`, Icon: HiOutlineMail },
    phone && { label: "Call", href: `tel:${phone}`, Icon: HiOutlinePhone },
    linkedin && { label: "LinkedIn", href: linkedin, Icon: FaLinkedinIn, external: true },
    facebook && { label: "Facebook", href: facebook, Icon: FaFacebookF, external: true },
    github && { label: "GitHub", href: github, Icon: FaGithub, external: true },
  ].filter(Boolean);

  return (
    <div aria-label={`Connect with ${name}`} role="group" className="flex flex-wrap items-center gap-2 border-t border-[#ecd8a4]/30 pt-4">
      {links.map(({ label, href, Icon, external }, index) => {
        const primary = index === 0;
        const accessibleName = external ? `${name} on ${label}` : `${label} ${name}`;
        return (
          <a
            key={label}
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            aria-label={accessibleName}
            title={accessibleName}
            className={primary ? primaryContactClass : socialContactClass}
          >
            <Icon aria-hidden="true" className="text-lg" />
            {primary && label}
          </a>
        );
      })}
    </div>
  );
}

function Portrait({ id, initials, name, position }) {
  const image = portraitFor(id);
  const [failed, setFailed] = useState(false);
  return (
    <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#315747] ring-1 ring-[#ecd8a4]/65 ring-offset-[3px] ring-offset-[#204536]">
      {image && !failed ? (
        <img
          src={image}
          alt={name}
          decoding="async"
          onError={() => setFailed(true)}
          style={{ objectPosition: position }}
          className="h-full w-full object-cover"
        />
      ) : (
        <div aria-hidden="true" className="grid h-full place-items-center bg-linear-to-br from-[#426b54] to-[#203c32]">
          <span className="font-serif text-[clamp(1.8rem,5vw,3rem)] leading-none text-[#f8f3df]">{initials}</span>
        </div>
      )}
    </div>
  );
}

function DeveloperCard({ developer }) {
  const nameId = `developer-${developer.id}-name`;
  return (
    <article aria-labelledby={nameId} className="min-w-0">
      <div className="relative isolate overflow-hidden rounded-[1.4rem] border border-[#6d8067] bg-linear-to-br from-[#112c22] via-[#173a2d] to-[#28503e] p-5 shadow-[0_21px_38px_-25px_#183e2c] sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-20 -z-10 size-80 rounded-full border border-[#ecd8a4]/18" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-25 -right-14 -z-10 size-80 rounded-full border border-[#ecd8a4]/12" />

        <div className="grid grid-cols-[minmax(0,1fr)_clamp(3.75rem,22vw,7.5rem)] items-center gap-4 py-2 sm:min-h-48 sm:gap-7">
          <div className="min-w-0">
            <p className="text-[0.69rem] font-semibold leading-5 tracking-[0.13em] text-[#ecd8a4] uppercase sm:text-xs">
              {developer.role}
            </p>
            <h2 id={nameId} className="mt-2 wrap-anywhere font-serif text-[clamp(1.6rem,5.5vw,2.55rem)] leading-[1.05] tracking-[-0.035em] text-[#fffaf0]">
              {developer.name}
            </h2>
            <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#d3e2d7] sm:text-sm">
              <HiOutlineAcademicCap aria-hidden="true" className="mt-0.5 shrink-0 text-base text-[#ecd8a4]" />
              <div>
                <p>Software Engineering · {developer.session}</p>
                <p title="Shahjalal University of Science and Technology">SUST</p>
              </div>
            </div>
          </div>
          <Portrait id={developer.id} initials={developer.initials} name={developer.name} position={developer.portraitPosition} />
        </div>

        <div className="mt-4">
          <DeveloperContacts developer={developer} />
        </div>
      </div>
    </article>
  );
}

export default function Developer() {
  return (
    <main className="min-h-screen bg-[#f7f9f0]">
      <section className="mx-auto max-w-[1120px] px-4 pt-28 pb-16 sm:px-7 sm:pt-32 sm:pb-20">
        <header className="mx-auto mb-8 max-w-2xl text-center sm:mb-11">
          <h1 className="font-serif text-[clamp(2.45rem,7vw,4.5rem)] leading-[1.04] tracking-[-0.055em] text-[#153c2b]">
            Developer Connect
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#475d50] sm:text-base">
            Meet the developers behind Chattogram Forum, SUST.
          </p>
        </header>

        <div className="mx-auto grid max-w-[560px] gap-7 lg:max-w-none lg:grid-cols-2 lg:gap-6">
          {developers.map(developer => <DeveloperCard key={developer.id} developer={developer} />)}
        </div>
      </section>
    </main>
  );
}
