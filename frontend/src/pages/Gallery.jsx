import { onImageError } from "../utils/images";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";

import { HiOutlineHome, HiOutlinePhotograph, HiOutlineCalendar, HiOutlineX, HiOutlineFilter, HiOutlineSearch, HiOutlineCollection } from "react-icons/hi";

import { useDebounced, usePublicList, usePublicRecord } from "../hooks/usePublicData";
import { DemoNotice, LoadingState, ErrorState, Pagination, ImageFallback } from "../components/common/PublicUi";
import Modal from "../components/common/Modal";

/* =========================================================
   FILTERS
========================================================= */

const filters = [
  {
    id: "all",
    label: "All",
  },
  {
    id: "events",
    label: "Events",
  },
  {
    id: "cultural",
    label: "Cultural",
  },
  {
    id: "social",
    label: "Social Activities",
  },
  {
    id: "reunions",
    label: "Reunions",
  },
  {
    id: "others",
    label: "Others",
  },
];

/* =========================================================
   DATE FORMAT
========================================================= */

const formatDate = (dateString) => {
  if (!dateString) return "";

  const [year, month, day] = dateString
    .split("-")
    .map(Number);

  return new Date(
    year,
    month - 1,
    day
  ).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/* =========================================================
   CATEGORY NORMALIZER

   Shared gallery data may contain values like:
   "Events"
   "Cultural"
   "Social Activities"
   "Reunions"
   "Others"

   Filters use:
   events
   cultural
   social
   reunions
   others
========================================================= */

const normalizeCategory = (category) => {
  const value = category
    ?.trim()
    .toLowerCase();

  if (value === "events") {
    return "events";
  }

  if (value === "cultural") {
    return "cultural";
  }

  if (
    value === "social" ||
    value === "social activities"
  ) {
    return "social";
  }

  if (
    value === "reunion" ||
    value === "reunions"
  ) {
    return "reunions";
  }

  return "others";
};

/* =========================================================
   CATEGORY LABEL
========================================================= */

const getCategoryLabel = (category) => {
  const normalizedCategory =
    normalizeCategory(category);

  const found = filters.find(
    (filter) =>
      filter.id === normalizedCategory
  );

  return found?.label || category;
};

/* =========================================================
   GALLERY PAGE
========================================================= */

const Gallery = () => {
  const ease = [0.22, 1, 0.36, 1];
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedPhotoId = searchParams.get("photo");
  const committeeId = searchParams.get("committee") || searchParams.get("committeeId") || "";
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const category = activeFilter === "all" ? "" : activeFilter.startsWith("custom:") ? activeFilter.slice(7) : filters.find((filter) => filter.id === activeFilter)?.label;
  const { data: activeGallery, loading, error, retry, meta, page, setPage } = usePublicList("/gallery", { search: debouncedSearch, category, committeeId }, 24);
  const { data: committees } = usePublicList("/committees", {}, 100);
  const photo = usePublicRecord(selectedPhotoId ? `/gallery/${encodeURIComponent(selectedPhotoId)}` : null);
  const filteredGallery = activeGallery;
  const selectedImage = photo.data;
  const selectedIndex = selectedImage ? filteredGallery.findIndex((item) => item.id === selectedImage.id) : -1;
  const getFilterCount = (filterId) => filterId === "all" ? (meta.counts?.all ?? meta.total ?? 0) : (meta.counts?.[filterId] ?? "");
  const openImage = (item) => { const params = new URLSearchParams(searchParams); params.set("photo", item.id); setSearchParams(params, { replace: true }); };
  const closeImage = () => { const params = new URLSearchParams(searchParams); params.delete("photo"); setSearchParams(params, { replace: true }); };
  const showPreviousImage = () => { if (filteredGallery.length > 1) openImage(filteredGallery[(selectedIndex <= 0 ? filteredGallery.length : selectedIndex) - 1]); };
  const showNextImage = () => { if (filteredGallery.length > 1) openImage(filteredGallery[(selectedIndex + 1) % filteredGallery.length]); };
  const clearFilters = () => { setActiveFilter("all"); setSearch(""); };
  const selectCommittee = (id) => { const params = new URLSearchParams(searchParams); params.delete("committeeId"); if (id) params.set("committee", id); else params.delete("committee"); setSearchParams(params); };

  return (
    <main className="min-h-screen bg-[#FFFFF3]">
      <DemoNotice show={meta.demoData} />
      {/* =================================================
          01. HERO
      ================================================== */}

      <section
        className="
          relative
          overflow-hidden
          border-b
          border-[#7FB59C]/15
          px-5
          py-20
          sm:px-6
          sm:py-24
          md:px-8
          lg:px-10
          lg:py-28
          xl:px-14
          2xl:px-16
        "
      >
        {/* Background Decoration */}

        <div
          className="
            pointer-events-none
            absolute
            -right-[170px]
            -top-[210px]
            h-[520px]
            w-[520px]
            rounded-full
            bg-[#7FB59C]/10
            blur-[100px]
          "
        />

        <div
          className="
            pointer-events-none
            absolute
            -bottom-[180px]
            left-[18%]
            h-[360px]
            w-[360px]
            rounded-full
            border
            border-[#7FB59C]/10
          "
        />

        <div className="relative mx-auto max-w-[1400px]">
          {/* Breadcrumb */}

          <motion.div
            initial={{
              opacity: 0,
              y: -10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.5,
              ease,
            }}
            className="
              mb-10
              flex
              items-center
              gap-2
              text-[11px]
              font-medium
              text-[#4B5563]
            "
          >
            <Link
              to="/"
              className="
                flex
                items-center
                gap-1.5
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
              Gallery
            </span>
          </motion.div>

          {/* Hero */}

          <div
            className="
              grid
              grid-cols-1
              gap-12
              lg:grid-cols-[1.15fr_0.85fr]
              lg:items-end
              lg:gap-16
            "
          >
            {/* Left */}

            <div>
              <motion.div
                initial={{
                  opacity: 0,
                  y: 15,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.6,
                  delay: 0.1,
                  ease,
                }}
                className="
                  mb-5
                  flex
                  items-center
                  gap-3
                "
              >
                <span
                  className="
                    h-[2px]
                    w-[38px]
                    bg-[#7FB59C]
                  "
                />

                <p
                  className="
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-[0.2em]
                    text-[#5C9A81]
                    sm:text-[11px]
                  "
                >
                  Our Memories
                </p>
              </motion.div>

              <motion.h1
                initial={{
                  opacity: 0,
                  y: 30,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.75,
                  delay: 0.15,
                  ease,
                }}
                className="
                  max-w-[900px]
                  text-[42px]
                  font-bold
                  leading-[1.03]
                  tracking-[-0.045em]
                  text-black
                  sm:text-[54px]
                  md:text-[63px]
                  lg:text-[69px]
                  xl:text-[76px]
                "
              >
                Moments That Tell
                <br />

                <span className="text-[#5C9A81]">
                  Our Story.
                </span>
              </motion.h1>
            </div>

            {/* Right */}

            <motion.div
              initial={{
                opacity: 0,
                x: 30,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.7,
                delay: 0.3,
                ease,
              }}
              className="
                border-l-2
                border-[#7FB59C]
                pl-5
                sm:pl-7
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
                From freshers' receptions and cultural
                celebrations to reunions and social
                initiatives, explore the moments that
                shape the journey of Chattogram Forum,
                SUST.
              </p>

              <div
                className="
                  mt-5
                  flex
                  items-center
                  gap-2
                "
              >
                <HiOutlinePhotograph
                  className="
                    text-[18px]
                    text-[#5C9A81]
                  "
                />

                <p
                  className="
                    text-[11px]
                    font-semibold
                    uppercase
                    tracking-[0.12em]
                    text-[#5C9A81]
                  "
                >
                  Memories • Community • Legacy
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =================================================
          02. FILTERS
      ================================================== */}

      <section
        className="
          border-b
          border-[#7FB59C]/15
          bg-[#DCEDE4]/25
          px-5
          py-7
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
              mb-4
              flex
              flex-wrap
              items-center
              justify-between
              gap-3
            "
          >
            <div
              className="
                flex
                items-center
                gap-2
              "
            >
              <HiOutlineFilter
                className="
                  text-[17px]
                  text-[#5C9A81]
                "
              />

              <p
                className="
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-[0.15em]
                  text-[#5C9A81]
                "
              >
                Browse Gallery
              </p>
            </div>

            <p
              className="
                text-[9px]
                text-[#4B5563]
              "
            >
              Showing{" "}
              <strong className="text-[#5C9A81]">
                {meta.total || 0}
              </strong>{" "}
              photos
            </p>
          </div>

          {/* Category Buttons */}

          <div
            className="
              flex
              gap-2
              overflow-x-auto
              pb-2
            "
          >
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() =>
                  setActiveFilter(
                    filter.id
                  )
                }
                className={`
                  shrink-0
                  border
                  px-4
                  py-2.5
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.08em]
                  transition-all
                  duration-300

                  ${
                    activeFilter ===
                    filter.id
                      ? "border-[#7FB59C] bg-[#7FB59C] text-white"
                      : "border-[#7FB59C]/25 bg-[#FFFFF3] text-[#4B5563] hover:border-[#7FB59C] hover:text-[#5C9A81]"
                  }
                `}
              >
                {filter.label}

                <span
                  className={`
                    ml-2

                    ${
                      activeFilter ===
                      filter.id
                        ? "text-white/70"
                        : "text-[#5C9A81]"
                    }
                  `}
                >
                  {getFilterCount(
                    filter.id
                  )}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}

          <div className="relative mt-4">
            <HiOutlineSearch
              className="
                pointer-events-none
                absolute
                left-4
                top-1/2
                -translate-y-1/2
                text-[18px]
                text-[#5C9A81]
              "
            />

            <input
              type="search"
              aria-label="Search gallery"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search photos by title, description or category..."
              className="
                w-full
                border
                border-[#7FB59C]/25
                bg-[#FFFFF3]
                py-3.5
                pl-11
                pr-11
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
                onClick={() =>
                  setSearch("")
                }
                aria-label="Clear search"
                className="
                  absolute
                  right-4
                  top-1/2
                  -translate-y-1/2
                  text-[#4B5563]
                  hover:text-[#5C9A81]
                "
              >
                <HiOutlineX />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* =================================================
          03. PHOTO GALLERY
      ================================================== */}

      <section
        className="
          px-4
          py-14
          sm:px-6
          sm:py-18
          md:px-8
          lg:px-10
          lg:py-20
          xl:px-14
          2xl:px-16
        "
      >
        <div className="mx-auto max-w-[1500px]">
          {/* Header */}

          <div
            className="
              mb-7
              flex
              items-end
              justify-between
              gap-4
              border-b
              border-[#7FB59C]/15
              pb-5
            "
          >
            <div>
              <p
                className="
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.17em]
                  text-[#5C9A81]
                "
              >
                Photo Archive
              </p>

              <h2
                className="
                  mt-2
                  text-[28px]
                  font-bold
                  tracking-[-0.035em]
                  text-black
                  sm:text-[34px]
                "
              >
                Forum Memories
              </h2>
            </div>

            <div
              className="
                hidden
                items-center
                gap-1.5
                text-[9px]
                text-[#4B5563]
                sm:flex
              "
            >
              <HiOutlineCollection
                className="
                  text-[15px]
                  text-[#5C9A81]
                "
              />

              {meta.total || 0} Photos
            </div>
          </div>

          <div className="public-filters"><label>Category <select aria-label="Gallery category" value={category || ""} onChange={(event) => setActiveFilter(!event.target.value ? "all" : filters.find((item) => item.label === event.target.value)?.id || `custom:${event.target.value}`)}><option value="">All categories</option>{(meta.filters?.categories || []).map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>Committee <select aria-label="Gallery committee" value={committees.find((item) => item.id === committeeId || String(item.legacyId) === committeeId)?.id || committeeId} onChange={(event) => selectCommittee(event.target.value)}><option value="">All committees</option>{committees.map((committee) => <option key={committee.id} value={committee.id}>{committee.name}</option>)}</select></label></div>
          {/* =================================================
              MASONRY GALLERY
          ================================================== */}

          {loading ? <LoadingState label="Loading gallery…" /> : error ? <ErrorState message={error} onRetry={retry} /> : filteredGallery.length > 0 ? (
            <div
              className="
                columns-2
                gap-2.5
                md:columns-3
                md:gap-3
                lg:columns-4
                lg:gap-4
              "
            >
              <AnimatePresence>
                {filteredGallery.map(
                  (item, index) => {
                    const imageRatio =
                      index % 5 === 0
                        ? "aspect-[4/5]"
                        : index % 4 ===
                            0
                          ? "aspect-square"
                          : index %
                                3 ===
                              0
                            ? "aspect-[3/4]"
                            : "aspect-[4/3]";

                    return (
                      <motion.button
                        layout
                        key={item.id}
                        id={`gallery-photo-${item.id}`}
                        type="button"
                        onClick={() =>
                          openImage(
                            item
                          )
                        }
                        initial={{
                          opacity: 0,
                          y: 18,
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
                          duration: 0.4,
                          delay: Math.min(
                            index *
                              0.025,
                            0.15
                          ),
                          ease,
                        }}
                        className="
                          group
                          relative
                          mb-2.5
                          block
                          w-full
                          cursor-pointer
                          break-inside-avoid
                          overflow-hidden
                          bg-[#DCEDE4]
                          text-left
                          focus:outline-none
                          focus-visible:ring-2
                          focus-visible:ring-[#7FB59C]
                          md:mb-3
                          lg:mb-4
                        "
                      >
                        <div
                          className={`
                            relative
                            w-full
                            overflow-hidden
                            ${imageRatio}
                          `}
                        >
                          {/* Image */}

                          <img onError={(event) => onImageError(event, "/images/sust-campus.jpg")}
                            src={
                              item.image
                            }
                            alt={
                              item.title
                            }
                            loading="lazy"
                            className="
                              h-full
                              w-full
                              object-cover
                              transition-transform
                              duration-700
                              ease-out
                              group-hover:scale-[1.055]
                            "
                          />

                          {/* Overlay */}

                          <div
                            className="
                              absolute
                              inset-0
                              bg-gradient-to-t
                              from-black/80
                              via-black/10
                              to-transparent
                              opacity-75
                              transition-opacity
                              duration-300
                              group-hover:opacity-95
                            "
                          />

                          {/* Category */}

                          <span
                            className="
                              absolute
                              left-2
                              top-2
                              bg-[#7FB59C]/90
                              px-2
                              py-1
                              text-[6px]
                              font-bold
                              uppercase
                              tracking-[0.09em]
                              text-white
                              backdrop-blur-sm
                              sm:left-3
                              sm:top-3
                              sm:text-[7px]
                            "
                          >
                            {getCategoryLabel(
                              item.category
                            )}
                          </span>

                          {/* Information */}

                          <div
                            className="
                              absolute
                              bottom-0
                              left-0
                              right-0
                              p-2.5
                              sm:p-4
                              lg:p-5
                            "
                          >
                            <p
                              className="
                                hidden
                                items-center
                                gap-1
                                text-[7px]
                                font-medium
                                text-white/75
                                sm:flex
                              "
                            >
                              <HiOutlineCalendar />

                              {formatDate(
                                item.date
                              )}
                            </p>

                            <h3
                              className="
                                mt-1
                                line-clamp-2
                                text-[10px]
                                font-bold
                                leading-[1.3]
                                text-white
                                sm:text-[13px]
                                lg:text-[15px]
                              "
                            >
                              {
                                item.title
                              }
                            </h3>

                            <div
                              className="
                                mt-1.5
                                hidden
                                items-center
                                justify-between
                                gap-2
                                sm:flex
                              "
                            >
                              <span
                                className="
                                  text-[7px]
                                  font-medium
                                  text-white/65
                                  lg:text-[8px]
                                "
                              >
                                {
                                  item.committeeTerm
                                }
                              </span>

                              <span
                                className="
                                  translate-y-1
                                  text-[7px]
                                  font-semibold
                                  uppercase
                                  tracking-[0.08em]
                                  text-white
                                  opacity-0
                                  transition-all
                                  duration-300
                                  group-hover:translate-y-0
                                  group-hover:opacity-100
                                "
                              >
                                View
                              </span>
                            </div>
                          </div>

                          {/* Border */}

                          <span
                            className="
                              pointer-events-none
                              absolute
                              inset-0
                              border
                              border-white/0
                              transition-colors
                              duration-300
                              group-hover:border-white/30
                            "
                          />
                        </div>
                      </motion.button>
                    );
                  }
                )}
              </AnimatePresence>
            </div>
          ) : (
            /* =================================================
                EMPTY STATE
            ================================================== */

            <motion.div
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="
                border
                border-[#7FB59C]/20
                bg-[#DCEDE4]/20
                px-6
                py-16
                text-center
              "
            >
              <div
                className="
                  mx-auto
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center
                  rounded-full
                  bg-[#DCEDE4]
                  text-[25px]
                  text-[#5C9A81]
                "
              >
                <HiOutlinePhotograph />
              </div>

              <h3
                className="
                  mt-5
                  text-[20px]
                  font-bold
                  text-black
                "
              >
                No photos found
              </h3>

              <p
                className="
                  mx-auto
                  mt-2
                  max-w-[430px]
                  text-[11px]
                  leading-[1.8]
                  text-[#4B5563]
                "
              >
                There are no gallery
                photos matching your
                current category or
                search.
              </p>

              <button
                type="button"
                onClick={
                  clearFilters
                }
                className="
                  mt-6
                  bg-[#7FB59C]
                  px-5
                  py-3
                  text-[10px]
                  font-semibold
                  text-white
                  hover:bg-[#5C9A81]
                "
              >
                View All Photos
              </button>
            </motion.div>
          )}
          <Pagination meta={meta} page={page} onPage={setPage} loading={loading} />
        </div>
      </section>

      {/* =================================================
          04. GALLERY LEGACY
      ================================================== */}

      <section
        className="
          bg-[#DCEDE4]/35
          px-5
          py-16
          sm:px-6
          sm:py-20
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
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.7,
            ease,
          }}
          className="
            mx-auto
            grid
            max-w-[1200px]
            gap-8
            border
            border-[#7FB59C]/20
            bg-[#FFFFF3]
            px-6
            py-9
            sm:px-9
            md:grid-cols-[auto_1fr]
            md:items-center
            lg:px-12
          "
        >
          <div
            className="
              flex
              h-14
              w-14
              items-center
              justify-center
              rounded-full
              bg-[#DCEDE4]
              text-[25px]
              text-[#5C9A81]
            "
          >
            <HiOutlinePhotograph />
          </div>

          <div>
            <p
              className="
                text-[9px]
                font-semibold
                uppercase
                tracking-[0.17em]
                text-[#5C9A81]
              "
            >
              Our Visual Archive
            </p>

            <h2
              className="
                mt-2
                text-[25px]
                font-bold
                tracking-[-0.03em]
                text-black
                sm:text-[30px]
              "
            >
              Every photo becomes part
              of{" "}

              <span className="text-[#5C9A81]">
                our history.
              </span>
            </h2>

            <p
              className="
                mt-3
                max-w-[720px]
                text-[11px]
                leading-[1.8]
                text-[#4B5563]
                sm:text-[12px]
              "
            >
              Our gallery preserves
              memories across generations
              of Chattogram Forum, SUST,
              allowing current students
              and alumni to revisit the
              activities and experiences
              that shaped our community.
            </p>
          </div>
        </motion.div>
      </section>

      {/* =================================================
          05. LIGHTBOX
      ================================================== */}

      {selectedPhotoId && <Modal title={selectedImage?.title || "Gallery photo"} onClose={closeImage} className="public-gallery-modal" onKeyDown={(event) => { if (event.key === "ArrowLeft") { event.preventDefault(); showPreviousImage(); } if (event.key === "ArrowRight") { event.preventDefault(); showNextImage(); } }}>
        {photo.loading ? <LoadingState label="Loading photo…" /> : photo.error ? <ErrorState message={photo.error} onRetry={photo.retry} /> : selectedImage && <>
          <ImageFallback src={selectedImage.image} alt={selectedImage.title} className="public-gallery-image" />
          <div className="public-gallery-caption"><p>{getCategoryLabel(selectedImage.category)} · {formatDate(selectedImage.date)}</p><p>{selectedImage.description}</p>{selectedImage.committee?.name && <p>{selectedImage.committee?.name}</p>}</div>
          {filteredGallery.length > 1 && <nav aria-label="Gallery photos" className="public-pagination"><button className="public-button public-button-secondary" type="button" onClick={showPreviousImage}>Previous photo</button><span>{selectedIndex >= 0 ? `${selectedIndex + 1} of ${filteredGallery.length} on this page` : "Selected photo"}</span><button className="public-button public-button-secondary" type="button" onClick={showNextImage}>Next photo</button></nav>}
        </>}
      </Modal>}

    </main>
  );
};

export default Gallery;