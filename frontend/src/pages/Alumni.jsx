import { HiOutlinePhone } from "react-icons/hi";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";

import { HiOutlineHome, HiOutlineSearch, HiOutlineAcademicCap, HiOutlineBriefcase, HiOutlineLocationMarker, HiOutlineMail, HiOutlineUserGroup, HiOutlineFilter, HiOutlineX, HiOutlinePlus } from "react-icons/hi";

import { FaFacebookF, FaLinkedinIn } from "react-icons/fa";

import { useDebounced, usePublicList } from "../hooks/usePublicData";
import { DemoNotice, ErrorState, Pagination } from "../components/common/PublicUi";
import ApplicationForm from "../components/common/ApplicationForm";

const Alumni = () => {
  const ease = [0.22, 1, 0.36, 1];
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [country, setCountry] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const debouncedSearch = useDebounced(search);
  const { data: approvedAlumni, loading: directoryLoading, error: directoryError, meta, page, setPage, retry } = usePublicList("/alumni", { search: debouncedSearch, department, country }, 24);
  const loading = directoryLoading;
  const departments = meta.filters?.departments || [];
  const countries = meta.filters?.countries || [];
  const filteredAlumni = approvedAlumni;
  const hasFilters = !!search.trim() || department !== "All" || country !== "All";
  const clearFilters = () => { setSearch(""); setDepartment("All"); setCountry("All"); };
  const getAlumniImage = (alumni) => alumni.image || (alumni.gender === "female" ? "/images/female-avatar.png" : "/images/male-avatar.png");
  const handleImageError = (event, alumni) => { if (!event.currentTarget.dataset.fallback) { event.currentTarget.dataset.fallback = "true"; event.currentTarget.src = alumni.gender === "female" ? "/images/female-avatar.png" : "/images/male-avatar.png"; } };
  const openForm = () => setShowForm(true);

  return (
    <main className="min-h-screen bg-[#FFFFF3]">
      <DemoNotice show={meta.demoData} />
      {/* =====================================================
          HERO
      ====================================================== */}

      <section
        className="
          relative overflow-hidden
          border-b border-[#7FB59C]/15
          px-5 py-16
          sm:px-6 sm:py-20
          md:px-8 md:py-24
          lg:px-10 lg:py-28
          xl:px-14
          2xl:px-16
        "
      >
        <div
          className="
            pointer-events-none
            absolute -right-[170px] -top-[210px]
            h-[520px] w-[520px]
            rounded-full
            bg-[#7FB59C]/10
            blur-[100px]
          "
        />

        <div
          className="
            pointer-events-none
            absolute -bottom-[180px] left-[18%]
            h-[360px] w-[360px]
            rounded-full
            border border-[#7FB59C]/10
          "
        />

        <div className="relative mx-auto max-w-[1400px]">
          {/* Breadcrumb */}

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              ease,
            }}
            className="
              mb-8 flex items-center gap-2
              text-[11px] font-medium
              text-[#4B5563]
              md:mb-10
            "
          >
            <Link
              to="/"
              className="
                flex items-center gap-1.5
                transition-colors
                hover:text-[#5C9A81]
              "
            >
              <HiOutlineHome className="text-[14px]" />

              Home
            </Link>

            <span className="text-[#7FB59C]">
              /
            </span>

            <span className="text-[#5C9A81]">
              Alumni
            </span>
          </motion.div>

          <div
            className="
              grid grid-cols-1 gap-10
              lg:grid-cols-[1.15fr_0.85fr]
              lg:items-end lg:gap-16
            "
          >
            <div>
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.1,
                  ease,
                }}
                className="mb-5 flex items-center gap-3"
              >
                <span className="h-[2px] w-[38px] bg-[#7FB59C]" />

                <p
                  className="
                    text-[11px] font-semibold
                    uppercase tracking-[0.2em]
                    text-[#5C9A81]
                    sm:text-[11px]
                  "
                >
                  Our Alumni
                </p>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.75,
                  delay: 0.15,
                  ease,
                }}
                className="
                  max-w-[900px]
                  text-[40px] font-bold
                  leading-[1.03]
                  tracking-[-0.045em]
                  text-black
                  sm:text-[52px]
                  md:text-[62px]
                  lg:text-[69px]
                  xl:text-[76px]
                "
              >
                Beyond Campus,

                <br />

                <span className="text-[#5C9A81]">
                  Forever Connected.
                </span>
              </motion.h1>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.7,
                delay: 0.3,
                ease,
              }}
              className="
                border-l-2
                border-[#7FB59C]
                pl-5 sm:pl-7
              "
            >
              <p
                className="
                  max-w-[520px]
                  text-[14px]
                  leading-[1.9]
                  text-[#4B5563]
                  sm:text-[15px]
                  lg:text-[16px]
                "
              >
                Our alumni carry the spirit of Chattogram
                Forum, SUST beyond campus, building careers,
                communities and connections across Bangladesh
                and around the world.
              </p>

              <div className="mt-5 flex items-center gap-2">
                <HiOutlineUserGroup
                  className="text-[18px] text-[#5C9A81]"
                />

                <p
                  className="
                    text-[11px]
                    font-semibold uppercase
                    tracking-[0.12em]
                    text-[#5C9A81]
                  "
                >
                  Connect • Grow • Give Back
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================
          SEARCH & FILTER
      ====================================================== */}

      <section
        className="
          border-b border-[#7FB59C]/15
          bg-[#DCEDE4]/25
          px-4 py-7
          sm:px-6
          md:px-8
          lg:px-10
          xl:px-14
          2xl:px-16
        "
      >
        <div className="mx-auto max-w-[1400px]">
          <div
            className="
              mb-4 flex flex-wrap
              items-center justify-between
              gap-3
            "
          >
            <div className="flex items-center gap-2">
              <HiOutlineFilter
                className="text-[17px] text-[#5C9A81]"
              />

              <p
                className="
                  text-[11px] font-semibold
                  uppercase tracking-[0.15em]
                  text-[#5C9A81]
                "
              >
                Find Alumni
              </p>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="
                  flex items-center gap-1
                  text-[11px] font-semibold
                  text-[#5C9A81]
                  hover:text-black
                "
              >
                <HiOutlineX />

                Clear Filters
              </button>
            )}
          </div>

          {/* Search */}

          <div className="relative">
            <HiOutlineSearch
              className="
                pointer-events-none
                absolute left-4 top-1/2
                -translate-y-1/2
                text-[18px]
                text-[#5C9A81]
              "
            />

            <input
              type="search"
              aria-label="Search alumni"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search name, profession, organization, department, country or city..."
              className="
                w-full
                border border-[#7FB59C]/25
                bg-[#FFFFF3]
                py-3.5 pl-11 pr-10
                text-[11px]
                text-black
                outline-none
                placeholder:text-[#4B5563]/50
                focus:border-[#7FB59C]
                sm:text-[12px]
              "
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="
                  absolute right-4 top-1/2
                  -translate-y-1/2
                  text-[#4B5563]
                  hover:text-[#5C9A81]
                "
              >
                <HiOutlineX />
              </button>
            )}
          </div>

          {/* Filter selects */}

          <div
            className="
              mt-3 grid
              grid-cols-2 gap-2
              sm:gap-3
            "
          >
            <div>
              <label
                htmlFor="department"
                className="
                  mb-1 block
                  text-[11px] font-semibold
                  uppercase tracking-[0.1em]
                  text-[#4B5563]
                "
              >
                Department
              </label>

              <select
                id="department"
                value={department}
                onChange={(event) =>
                  setDepartment(event.target.value)
                }
                className="
                  w-full
                  border border-[#7FB59C]/25
                  bg-[#FFFFF3]
                  px-2 py-3
                  text-[11px]
                  outline-none
                  focus:border-[#7FB59C]
                  sm:px-3 sm:text-[11px]
                "
              >
                <option value="All">
                  All Departments
                </option>

                {departments.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="country"
                className="
                  mb-1 block
                  text-[11px] font-semibold
                  uppercase tracking-[0.1em]
                  text-[#4B5563]
                "
              >
                Country
              </label>

              <select
                id="country"
                value={country}
                onChange={(event) =>
                  setCountry(event.target.value)
                }
                className="
                  w-full
                  border border-[#7FB59C]/25
                  bg-[#FFFFF3]
                  px-2 py-3
                  text-[11px]
                  outline-none
                  focus:border-[#7FB59C]
                  sm:px-3 sm:text-[11px]
                "
              >
                <option value="All">
                  All Countries
                </option>

                {countries.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          ALUMNI DIRECTORY
      ====================================================== */}

      <section
        className="
          px-3 py-14
          sm:px-5 sm:py-16
          md:px-6
          lg:px-8 lg:py-20
          xl:px-10
          2xl:px-12
        "
      >
        <div className="mx-auto max-w-[1600px]">
          {/* Heading */}

          <div
            className="
              mb-6 flex
              items-end
              justify-between
              gap-3
              border-b
              border-[#7FB59C]/15
              pb-4
              sm:mb-8
            "
          >
            <div>
              <p
                className="
                  text-[11px] font-semibold
                  uppercase tracking-[0.15em]
                  text-[#5C9A81]
                  sm:text-[11px]
                "
              >
                Alumni Directory
              </p>

              <h2
                className="
                  mt-1.5
                  text-[23px] font-bold
                  tracking-[-0.03em]
                  text-black
                  sm:text-[28px]
                  md:text-[32px]
                "
              >
                Explore Our Alumni
              </h2>
            </div>

            <div
              className="
                hidden items-center
                gap-1.5
                text-[11px]
                text-[#4B5563]
                sm:flex
              "
            >
              <HiOutlineUserGroup
                className="text-[#5C9A81]"
              />

              <strong className="text-[#5C9A81]">
                {meta.total || 0}
              </strong>

              Alumni
            </div>
          </div>

          {/* =================================================
              RESPONSIVE GRID

              Mobile  = 2
              Tablet  = 4
              Desktop = 6
          ================================================== */}

          {directoryLoading ? (
            <p role="status" className="border border-[#7FB59C]/20 bg-[#DCEDE4]/20 px-6 py-16 text-center text-sm text-[#4B5563]">
              Loading alumni...
            </p>
          ) : directoryError ? (
            <ErrorState message={directoryError} onRetry={retry} />
          ) : filteredAlumni.length > 0 ? (
            <motion.div
              layout
              className="
                grid
                grid-cols-2
                gap-2.5

                md:grid-cols-4
                md:gap-3

                lg:grid-cols-6
                lg:gap-3.5
              "
            >
              <AnimatePresence>
                {filteredAlumni.map(
                  (alumni, index) => (
                    <motion.article
                      layout
                      key={alumni._id}
                      initial={{
                        opacity: 0,
                        y: 15,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.96,
                      }}
                      transition={{
                        duration: 0.35,
                        delay: Math.min(
                          index * 0.025,
                          0.12
                        ),
                        ease,
                      }}
                      whileHover={{
                        y: -4,
                      }}
                      className="
                        group relative
                        flex h-full
                        min-w-0
                        flex-col
                        overflow-hidden
                        border
                        border-[#7FB59C]/20
                        bg-[#FFFFF3]
                        transition-all
                        duration-300
                        hover:border-[#7FB59C]/60
                        hover:shadow-[0_10px_28px_rgba(92,154,129,0.10)]
                      "
                    >
                      {/* Photo */}

                      <div
                        className="
                          relative
                          aspect-square
                          w-full
                          overflow-hidden
                          bg-[#DCEDE4]
                        "
                      >
                        <img
                          src={getAlumniImage(alumni)}
                          alt={alumni.name}
                          loading="lazy"
                          onError={(event) =>
                            handleImageError(
                              event,
                              alumni
                            )
                          }
                          className="
                            h-full w-full
                            object-cover object-top
                            transition-transform
                            duration-700
                            group-hover:scale-[1.05]
                          "
                        />

                        <div
                          className="
                            absolute inset-0
                            bg-gradient-to-t
                            from-black/45
                            via-transparent
                            to-transparent
                          "
                        />

                        {/* Session */}

                        <span
                          className="
                            absolute
                            bottom-2 left-2
                            bg-[#5C9A81]/90
                            px-1.5 py-1
                            text-[11px]
                            font-bold uppercase
                            tracking-[0.08em]
                            text-white
                            backdrop-blur-sm
                            sm:px-2
                            sm:text-[11px]
                          "
                        >
                          {alumni.session}
                        </span>
                      </div>

                      {/* Card Content */}

                      <div
                        className="
                          flex flex-1
                          flex-col
                          p-2.5
                          sm:p-3
                          lg:p-3
                        "
                      >
                        {/* Name */}

                        <h3
                          title={alumni.name}
                          className="
                            truncate
                            text-[11px]
                            font-bold
                            leading-tight
                            tracking-[-0.02em]
                            text-black
                            transition-colors
                            group-hover:text-[#5C9A81]
                            sm:text-[12px]
                            lg:text-[13px]
                          "
                        >
                          {alumni.name}
                        </h3>

                        {/* Department */}

                        <div
                          className="
                            mt-2
                            flex min-w-0
                            items-start
                            gap-1.5
                          "
                        >
                          <HiOutlineAcademicCap
                            className="
                              mt-[1px]
                              shrink-0
                              text-[11px]
                              text-[#5C9A81]
                            "
                          />

                          <p
                            title={alumni.department}
                            className="
                              line-clamp-2
                              min-w-0
                              text-[11px]
                              leading-[1.4]
                              text-[#4B5563]
                              sm:text-[11px]
                              lg:text-[11px]
                            "
                          >
                            {alumni.department}
                          </p>
                        </div>

                        {/* Profession */}

                        <div
                          className="
                            mt-2
                            flex min-w-0
                            items-start
                            gap-1.5
                          "
                        >
                          <HiOutlineBriefcase
                            className="
                              mt-[1px]
                              shrink-0
                              text-[11px]
                              text-[#5C9A81]
                            "
                          />

                          <div className="min-w-0">
                            <p
                              title={alumni.profession}
                              className="
                                truncate
                                text-[11px]
                                font-semibold
                                text-black
                                sm:text-[11px]
                                lg:text-[11px]
                              "
                            >
                              {alumni.profession}
                            </p>

                            <p
                              title={alumni.organization}
                              className="
                                mt-0.5
                                truncate
                                text-[11px]
                                text-[#4B5563]
                                sm:text-[11px]
                                lg:text-[11px]
                              "
                            >
                              {alumni.organization}
                            </p>
                          </div>
                        </div>

                        {/* Location */}

                        <div
                          className="
                            mt-2
                            flex min-w-0
                            items-center
                            gap-1.5
                          "
                        >
                          <HiOutlineLocationMarker
                            className="
                              shrink-0
                              text-[11px]
                              text-[#5C9A81]
                            "
                          />

                          <p
                            title={`${alumni.city}, ${alumni.country}`}
                            className="
                              truncate
                              text-[11px]
                              text-[#4B5563]
                              sm:text-[11px]
                              lg:text-[11px]
                            "
                          >
                            {alumni.city},{" "}
                            {alumni.country}
                          </p>
                        </div>

                        {/* Bio - desktop/tablet only */}

                        {alumni.bio && (
                          <p
                            className="
                              mt-2
                              hidden
                              line-clamp-2
                              text-[11px]
                              leading-[1.5]
                              text-[#4B5563]
                              md:block
                              lg:text-[11px]
                            "
                          >
                            {alumni.bio}
                          </p>
                        )}

                        {/* Contact */}

                        <div className="mt-auto pt-3">
                          <div
                            className="
                              flex items-center
                              justify-between
                              gap-1
                              border-t
                              border-[#7FB59C]/15
                              pt-2.5
                            "
                          >
                            <span
                              className="
                                hidden
                                text-[11px]
                                font-semibold
                                uppercase
                                tracking-[0.08em]
                                text-[#5C9A81]
                                sm:block
                                lg:text-[11px]
                              "
                            >
                              Connect
                            </span>

                            <div
                              className="
                                flex
                                items-center
                                gap-1
                              "
                            >
                              {alumni.email && (
                                <motion.a
                                  href={`mailto:${encodeURIComponent(alumni.email).replace("%40", "@")}`}
                                  whileHover={{
                                    y: -2,
                                  }}
                                  whileTap={{
                                    scale: 0.9,
                                  }}
                                  title={alumni.email}
                                  aria-label={`Email ${alumni.name}`}
                                  className="
                                    flex
                                    h-6 w-6
                                    items-center
                                    justify-center
                                    rounded-full
                                    border
                                    border-[#7FB59C]/25
                                    bg-[#DCEDE4]/60
                                    text-[11px]
                                    text-[#5C9A81]
                                    transition-all
                                    hover:bg-[#7FB59C]
                                    hover:text-white
                                    sm:h-7 sm:w-7
                                    sm:text-[11px]
                                  "
                                >
                                  <HiOutlineMail />
                                </motion.a>
                              )}

                              {alumni.phone && <a href={`tel:${alumni.phone.replace(/\s/g, "")}`} title={alumni.phone} aria-label={`Call ${alumni.name}`} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#7FB59C]/25 bg-[#DCEDE4]/60 text-[#487a64]"><HiOutlinePhone /></a>}
                                {alumni.facebook && (
                                <motion.a
                                  href={alumni.facebook}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  whileHover={{
                                    y: -2,
                                  }}
                                  whileTap={{
                                    scale: 0.9,
                                  }}
                                  title="Facebook"
                                  aria-label={`${alumni.name} Facebook`}
                                  className="
                                    flex
                                    h-6 w-6
                                    items-center
                                    justify-center
                                    rounded-full
                                    border
                                    border-[#7FB59C]/25
                                    bg-[#DCEDE4]/60
                                    text-[11px]
                                    text-[#5C9A81]
                                    transition-all
                                    hover:bg-[#7FB59C]
                                    hover:text-white
                                    sm:h-7 sm:w-7
                                    sm:text-[11px]
                                  "
                                >
                                  <FaFacebookF />
                                </motion.a>
                              )}

                              {alumni.linkedin && (
                                <motion.a
                                  href={alumni.linkedin}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  whileHover={{
                                    y: -2,
                                  }}
                                  whileTap={{
                                    scale: 0.9,
                                  }}
                                  title="LinkedIn"
                                  aria-label={`${alumni.name} LinkedIn`}
                                  className="
                                    flex
                                    h-6 w-6
                                    items-center
                                    justify-center
                                    rounded-full
                                    border
                                    border-[#7FB59C]/25
                                    bg-[#DCEDE4]/60
                                    text-[11px]
                                    text-[#5C9A81]
                                    transition-all
                                    hover:bg-[#7FB59C]
                                    hover:text-white
                                    sm:h-7 sm:w-7
                                    sm:text-[11px]
                                  "
                                >
                                  <FaLinkedinIn />
                                </motion.a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bottom hover line */}

                      <span
                        className="
                          pointer-events-none
                          absolute bottom-0 left-0
                          h-[3px] w-0
                          bg-[#7FB59C]
                          transition-all
                          duration-500
                          group-hover:w-full
                        "
                      />
                    </motion.article>
                  )
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            /* =================================================
               EMPTY STATE
            ================================================== */

            <div
              className="
                border
                border-[#7FB59C]/20
                bg-[#DCEDE4]/20
                px-6 py-16
                text-center
              "
            >
              <HiOutlineSearch
                className="
                  mx-auto
                  text-[30px]
                  text-[#5C9A81]
                "
              />

              <h3
                className="
                  mt-4 text-[20px]
                  font-bold text-black
                "
              >
                {hasFilters ? "No alumni found" : "No approved alumni yet"}
              </h3>

              {hasFilters && (
                <>
                  <p className="mt-2 text-[11px] text-[#4B5563]">
                    Try changing your search or filter options.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 bg-[#7FB59C] px-5 py-3 text-[11px] font-semibold text-white hover:bg-[#5C9A81]"
                  >
                    Clear Filters
                  </button>
                </>
              )}
            </div>
          )}
          <Pagination meta={meta} page={page} onPage={setPage} loading={loading} />
        </div>
      </section>

      {/* =====================================================
          JOIN ALUMNI DIRECTORY
      ====================================================== */}

      <section
        className="
          bg-[#DCEDE4]/35
          px-5 py-16
          sm:px-6 sm:py-20
          md:px-8
          lg:px-10
          xl:px-14
        "
      >
        <motion.div
          initial={{
            opacity: 0,
            y: 25,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{ once: true }}
          transition={{
            duration: 0.7,
            ease,
          }}
          className="
            mx-auto
            flex max-w-[1200px]
            flex-col gap-7
            border
            border-[#7FB59C]/20
            bg-[#FFFFF3]
            px-6 py-9
            sm:px-9
            md:flex-row
            md:items-center
            md:justify-between
            lg:px-12
          "
        >
          <div>
            <p
              className="
                text-[11px]
                font-semibold uppercase
                tracking-[0.17em]
                text-[#5C9A81]
              "
            >
              Alumni Community
            </p>

            <h2
              className="
                mt-3
                max-w-[650px]
                text-[27px]
                font-bold
                tracking-[-0.03em]
                text-black
                sm:text-[33px]
              "
            >
              Are you an alumnus of SUST from

              <span className="text-[#5C9A81]">
                {" "}
                Chattogram?
              </span>
            </h2>

            <p
              className="
                mt-3 max-w-[650px]
                text-[12px]
                leading-[1.8]
                text-[#4B5563]
              "
            >
              Submit your information to join the
              Chattogram Forum, SUST alumni directory.
              Your profile will be published after
              review and approval.
            </p>
          </div>

          <motion.button
            type="button"
            onClick={openForm}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.97 }}
            className="
              inline-flex
              shrink-0
              items-center
              justify-center
              gap-2
              bg-[#7FB59C]
              px-6 py-3.5
              text-[11px]
              font-semibold
              text-white
              hover:bg-[#5C9A81]
            "
          >
            <HiOutlinePlus className="text-[17px]" />

            Submit Alumni Profile
          </motion.button>
        </motion.div>
      </section>

      {showForm && <ApplicationForm kind="alumni" onClose={() => setShowForm(false)} />}
    </main>
  );
};

export default Alumni;
