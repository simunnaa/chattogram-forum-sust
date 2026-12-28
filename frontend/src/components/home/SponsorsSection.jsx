import { useState } from "react";
import { HiOutlineExternalLink } from "react-icons/hi";
import { EmptyState } from "../common/PublicUi";

function SponsorLogo({ name, src }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#dce8de] bg-white p-3">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-[#edf4ed] font-serif text-2xl text-[#315c46]">
          {name.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function SponsorsSection({ sponsors = [] }) {
  const activeSponsors = sponsors
    .filter(sponsor => sponsor.active !== false)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  if (!activeSponsors.length) {
    return <EmptyState title="Sponsors & Partners" message="We welcome organizations interested in supporting the Forum. Contact us to get involved." />;
  }

  return (
    <section aria-labelledby="sponsors-title" className="bg-[#FFFFF3] py-16 md:py-20">
      <div className="mx-auto max-w-[1300px] px-5 md:px-8 lg:px-10">
        <header className="mx-auto mb-9 max-w-xl text-center">
          <h2 id="sponsors-title" className="text-3xl font-bold text-[#172b20] md:text-4xl">
            Sponsors &amp; Partners
          </h2>
        </header>

        <ul className="flex flex-wrap items-stretch justify-center gap-5">
          {activeSponsors.map(sponsor => (
            <li key={sponsor.id} className="flex w-full max-w-[350px] flex-col items-center gap-4 rounded-2xl border border-[#d4e4d8] bg-[#f8fbf5] px-6 py-7 text-center shadow-[0_16px_30px_-30px_#315c46] sm:w-[300px]">
              <SponsorLogo key={sponsor.companyLogo} name={sponsor.companyName} src={sponsor.companyLogo} />
              <h3 className="wrap-anywhere text-lg font-bold leading-snug text-[#173a2b]">{sponsor.companyName}</h3>
              {sponsor.website?.trim() && (
                <a
                  href={sponsor.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit the ${sponsor.companyName} website`}
                  className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#c5dbcc] px-3.5 text-sm font-semibold !text-[#205340] hover:bg-[#e6f1e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#205340]"
                >
                  Website <HiOutlineExternalLink aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default SponsorsSection;
