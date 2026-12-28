import { onImageError } from "../../utils/images";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiArrowLeft, HiArrowRight, HiOutlineLocationMarker } from "react-icons/hi";


const Hero = ({ heroSlides = [] }) => {
  const ease = [0.22, 1, 0.36, 1];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const reducedMotion = useReducedMotion();

  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === "undefined") return false;

    try { return heroSlides.length > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && sessionStorage.getItem("heroIntroShown") !== "true"; } catch { return false; }
  });

  const activeSlide = heroSlides[currentSlide % (heroSlides.length || 1)];

  // =====================================================
  // FULLSCREEN INTRO
  // =====================================================

  useEffect(() => {
    if (!showIntro) return;

    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      setShowIntro(false);

      try { sessionStorage.setItem("heroIntroShown", "true"); } catch { /* Storage may be disabled. */ }

      document.body.style.overflow = "";
    }, 3000);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [showIntro]);

  // =====================================================
  // AUTO SLIDESHOW
  // =====================================================

  useEffect(() => {
    if (showIntro || paused || interacting || reducedMotion || heroSlides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((previousSlide) =>
        previousSlide === heroSlides.length - 1
          ? 0
          : previousSlide + 1
      );
    }, 3500);

    return () => clearInterval(interval);
  }, [showIntro, paused, interacting, reducedMotion, heroSlides.length]);

  // =====================================================
  // SLIDER CONTROLS
  // =====================================================

  const handlePreviousSlide = () => {
    setCurrentSlide((previousSlide) =>
      previousSlide === 0
        ? heroSlides.length - 1
        : previousSlide - 1
    );
  };

  const handleNextSlide = () => {
    setCurrentSlide((previousSlide) =>
      previousSlide === heroSlides.length - 1
        ? 0
        : previousSlide + 1
    );
  };


  if (!activeSlide) return <section className="public-page"><div className="public-container"><p className="public-eyebrow">Shahjalal University of Science and Technology</p><h1 className="public-title">Chattogram Forum, SUST</h1><p className="public-description">Connected by our roots. Growing together as a community of students and alumni.</p><Link className="public-button" to="/members">Meet our members</Link></div></section>;
  const skipIntro = () => { setShowIntro(false); try { sessionStorage.setItem("heroIntroShown", "true"); } catch { /* Optional storage. */ } };

  return (
    <section onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocusCapture={() => setInteracting(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}
      className="
        relative
        overflow-hidden
        bg-[#FFFFF3]
      "
    >
      {/* =====================================================
          FULLSCREEN OPENING PHOTO
      ====================================================== */}

      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 1,
              ease,
            }}
            className="
              fixed
              inset-0
              z-[9999]
              h-[100dvh]
              w-screen
              overflow-hidden
              bg-black
            "
          >
            <button type="button" onClick={skipIntro} className="absolute top-5 right-5 z-50 rounded bg-[#FFFFF3] px-5 py-3 text-sm font-semibold text-black">Skip intro</button>
            {/* Image */}

            <motion.img onError={(event) => onImageError(event, "/images/sust-campus.jpg")}
              src={heroSlides[0].image}
              alt={heroSlides[0].name}
              initial={{
                scale: 1.08,
              }}
              animate={{
                scale: 1,
              }}
              transition={{
                duration: 3,
                ease,
              }}
              className="
                absolute
                inset-0
                h-full
                w-full
                object-cover
              "
            />

            {/* Dark overlay */}

            <div
              className="
                pointer-events-none
                absolute
                inset-0
                bg-black/15
              "
            />

            {/* Green tint */}

            <div
              className="
                pointer-events-none
                absolute
                inset-0
                bg-[#7FB59C]/5
              "
            />

            {/* Bottom gradient */}

            <div
              className="
                pointer-events-none
                absolute
                bottom-0
                left-0
                right-0
                h-[40%]
                bg-gradient-to-t
                from-black/50
                via-black/15
                to-transparent
              "
            />

            {/* Intro information */}

            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.8,
                delay: 0.25,
                ease,
              }}
              className="
                absolute
                bottom-10
                left-1/2
                z-10
                w-[90%]
                -translate-x-1/2
                text-center
                sm:bottom-14
                md:bottom-16
              "
            >
              <p
                className="
                  text-[17px]
                  font-semibold
                  text-white
                  drop-shadow-md
                  sm:text-xl
                  md:text-2xl
                "
              >
                {heroSlides[0].name}
              </p>

              <p
                className="
                  mt-2
                  text-xs
                  font-medium
                  text-white/80
                  sm:text-sm
                "
              >
                {heroSlides[0].location}
              </p>

              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: 55,
                }}
                transition={{
                  duration: 1,
                  delay: 0.4,
                  ease,
                }}
                className="
                  mx-auto
                  mt-4
                  h-[2px]
                  rounded-full
                  bg-[#7FB59C]
                "
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          BACKGROUND
      ====================================================== */}

      <div
        className="
          pointer-events-none
          absolute
          inset-0
          bg-[linear-gradient(135deg,rgba(127,181,156,0.07),transparent_45%)]
        "
      />

      {/* Background decoration */}

      <div
        className="
          pointer-events-none
          absolute
          -left-[180px]
          bottom-[-220px]
          h-[450px]
          w-[450px]
          rounded-full
          bg-[#7FB59C]/5
          blur-[80px]
        "
      />

      {/* =====================================================
          MAIN HERO
      ====================================================== */}

      <div
        className="
          relative
          mx-auto
          grid
          min-h-[calc(100vh-90px)]
          w-full
          max-w-[1600px]
          grid-cols-1
          items-center
          md:grid-cols-[46%_54%]
          lg:grid-cols-[44%_56%]
        "
      >
        {/* =====================================================
            LEFT CONTENT
        ====================================================== */}

        <div
          className="
            relative
            z-20

            px-5
            pb-10
            pt-12

            sm:px-6
            sm:pt-14

            md:px-8
            md:py-10

            lg:pl-10
            lg:pr-4

            xl:pl-14

            2xl:pl-16
          "
        >
          {/* Top label */}

          <motion.div
            initial={{
              opacity: 0,
              y: -15,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.6,
              ease,
            }}
            className="
              mb-5
              flex
              items-center
              gap-3
            "
          >
            <motion.span
              initial={{
                width: 0,
              }}
              animate={{
                width: 38,
              }}
              transition={{
                duration: 0.7,
                delay: 0.15,
                ease,
              }}
              className="
                h-[2px]
                bg-[#7FB59C]
              "
            />

            <p
              className="
                text-[10px]
                font-semibold
                uppercase
                tracking-[0.18em]
                text-[#5C9A81]

                sm:text-[11px]
                lg:text-[12px]
              "
            >
              Students • Alumni • Community
            </p>
          </motion.div>

          {/* Title */}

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
              delay: 0.1,
              ease,
            }}
            className="
              max-w-[680px]

              text-[43px]
              font-bold
              leading-[0.98]
              tracking-[-0.045em]
              text-black

              min-[400px]:text-[48px]

              sm:text-[58px]

              md:text-[49px]

              lg:text-[63px]

              xl:text-[73px]

              2xl:text-[80px]
            "
          >
            Stronger
            <br />

            Together,
            <br />

            <span className="text-[#5C9A81]">
              Beyond Campus
            </span>
          </motion.h1>

          {/* Description */}

          <motion.p
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.65,
              delay: 0.3,
              ease,
            }}
            className="
              mt-6
              max-w-[510px]

              text-[14px]
              leading-[1.8]
              text-[#4B5563]

              sm:text-[15px]

              lg:text-[16px]
            "
          >
            Connecting students, alumni, advisors and generations
            of Chattogram Forum at Shahjalal University of Science
            and Technology.
          </motion.p>

          {/* Buttons */}

          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.65,
              delay: 0.45,
              ease,
            }}
            className="
              mt-8
              flex
              flex-wrap
              items-center
              gap-3
            "
          >
            <motion.div
              whileHover={{
                y: -3,
              }}
              whileTap={{
                scale: 0.97,
              }}
            >
              <Link
                to="/about"
                className="
                  group
                  inline-flex
                  items-center
                  justify-center
                  gap-2
                  rounded-lg
                  bg-[#7FB59C]
                  px-6
                  py-3.5
                  text-[14px]
                  font-semibold
                  text-white
                  transition-colors
                  duration-300
                  hover:bg-[#5C9A81]
                "
              >
                Explore Forum

                <HiArrowRight
                  className="
                    text-[17px]
                    transition-transform
                    duration-300
                    group-hover:translate-x-1.5
                  "
                />
              </Link>
            </motion.div>

            <motion.div
              whileHover={{
                y: -3,
              }}
              whileTap={{
                scale: 0.97,
              }}
            >
              <Link
                to="/members"
                className="
                  inline-flex
                  items-center
                  justify-center
                  rounded-lg
                  border
                  border-[#7FB59C]
                  px-6
                  py-3.5
                  text-[14px]
                  font-semibold
                  text-[#5C9A81]
                  transition-colors
                  duration-300
                  hover:bg-[#DCEDE4]
                "
              >
                Our Members
              </Link>
            </motion.div>
          </motion.div>

          {/* Mini text */}

          <motion.div
            initial={{
              opacity: 0,
              x: -20,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            transition={{
              duration: 0.65,
              delay: 0.6,
              ease,
            }}
            className="
              mt-10
              flex
              items-center
              gap-3
            "
          >
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7FB59C]" />

              <span className="h-2.5 w-2.5 rounded-full bg-[#5C9A81]" />

              <span className="h-2.5 w-2.5 rounded-full bg-[#BFDCCF]" />
            </div>

            <p className="text-[12px] font-medium text-[#4B5563]">
              Community • Connection • Legacy
            </p>
          </motion.div>
        </div>

        {/* =====================================================
            NEW RIGHT IMAGE SECTION
        ====================================================== */}

        <motion.div
          initial={{
            opacity: 0,
            x: 60,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.9,
            delay: 0.2,
            ease,
          }}
          className="
            relative
            z-10
            mx-auto
            h-[400px]
            w-full
            max-w-[680px]

            px-5
            pb-10

            sm:h-[480px]
            sm:px-7

            md:h-[550px]
            md:px-5
            md:pb-0

            lg:h-[610px]
            lg:max-w-[760px]

            xl:h-[650px]
            xl:max-w-[820px]
          "
        >
          {/* =================================================
              BACKGROUND TEAL SHAPE
          ================================================== */}

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.9,
              rotate: -3,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              rotate: 0,
            }}
            transition={{
              duration: 1,
              delay: 0.35,
              ease,
            }}
            className="
              pointer-events-none
              absolute

              right-[2%]
              top-[8%]

              h-[72%]
              w-[78%]

              rounded-[36px]

              bg-[#DCEDE4]

              sm:right-[3%]
              sm:top-[7%]

              md:right-[2%]
              md:h-[76%]
              md:w-[80%]

              lg:rounded-[44px]
            "
          />

          {/* Small background block */}

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.8,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
            transition={{
              duration: 0.7,
              delay: 0.7,
              ease,
            }}
            className="
              pointer-events-none
              absolute

              left-[5%]
              top-[5%]

              h-[72px]
              w-[72px]

              rounded-2xl

              border
              border-[#7FB59C]/25

              bg-[#7FB59C]/10

              sm:h-[90px]
              sm:w-[90px]

              md:left-[2%]
              md:top-[7%]

              lg:h-[110px]
              lg:w-[110px]
            "
          />

          {/* Decorative dots */}

          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            transition={{
              duration: 0.7,
              delay: 0.9,
            }}
            className="
              pointer-events-none
              absolute
              right-[4%]
              top-[3%]
              hidden
              grid-cols-3
              gap-2
              sm:grid
            "
          >
            {Array.from({ length: 9 }).map((_, index) => (
              <span
                key={index}
                className="
                  h-1.5
                  w-1.5
                  rounded-full
                  bg-[#7FB59C]/50
                "
              />
            ))}
          </motion.div>

          {/* =================================================
              MAIN IMAGE CARD
          ================================================== */}

          <motion.div
            whileHover={{
              y: -7,
            }}
            transition={{
              duration: 0.35,
              ease,
            }}
            className="
              group
              absolute

              left-[5%]
              top-[12%]

              h-[72%]
              w-[88%]

              cursor-pointer

              overflow-hidden

              rounded-[26px]

              border-[6px]
              border-[#FFFFF3]

              bg-[#DCEDE4]

              shadow-[0_24px_60px_rgba(47,77,64,0.16)]

              sm:left-[7%]
              sm:h-[74%]
              sm:w-[86%]
              sm:rounded-[30px]

              md:left-[6%]
              md:top-[11%]
              md:h-[76%]
              md:w-[87%]

              lg:left-[5%]
              lg:w-[88%]
              lg:rounded-[36px]
            "
          >
            {/* Slideshow images */}

            <AnimatePresence initial={false}>
              <motion.img onError={(event) => onImageError(event, "/images/sust-campus.jpg")}
                key={activeSlide.id}
                src={activeSlide.image}
                alt={activeSlide.name}
                initial={{
                  opacity: 0,
                  scale: 1.08,
                  filter: "blur(3px)",
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                }}
                exit={{
                  opacity: 0,
                  scale: 1.035,
                  filter: "blur(2px)",
                }}
                transition={{
                  opacity: {
                    duration: 1.1,
                    ease: "easeInOut",
                  },

                  scale: {
                    duration: 1.8,
                    ease,
                  },

                  filter: {
                    duration: 0.8,
                    ease: "easeInOut",
                  },
                }}
                className="
                  absolute
                  inset-0
                  h-full
                  w-full
                  object-cover
                  object-center
                "
              />
            </AnimatePresence>

            {/* Image hover zoom */}

            <div
              className="
                pointer-events-none
                absolute
                inset-0
                z-10
                bg-[#7FB59C]/[0.03]
                transition-colors
                duration-500
                group-hover:bg-transparent
              "
            />

            {/* Bottom image gradient */}

            <div
              className="
                pointer-events-none
                absolute
                inset-x-0
                bottom-0
                z-10
                h-[42%]
                bg-gradient-to-t
                from-black/55
                via-black/15
                to-transparent
              "
            />

            

            {/* Bottom text inside photo */}

            <div
              className="
                absolute
                bottom-5
                left-5
                right-5
                z-20

                sm:bottom-6
                sm:left-6
                sm:right-6
              "
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeSlide.id}
                  initial={{
                    opacity: 0,
                    y: 12,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: -8,
                  }}
                  transition={{
                    duration: 0.45,
                    ease,
                  }}
                >
                  <p
                    className="
                      max-w-[400px]

                      text-[15px]
                      font-semibold
                      leading-tight
                      text-white

                      sm:text-[17px]

                      lg:text-[19px]
                    "
                  >
                    {activeSlide.name}
                  </p>

                  <div
                    className="
                      mt-2
                      flex
                      items-center
                      gap-1.5
                    "
                  >
                    <HiOutlineLocationMarker
                      className="
                        text-[14px]
                        text-[#BFDCCF]
                      "
                    />

                    <p
                      className="
                        text-[10px]
                        font-medium
                        text-white/75

                        sm:text-[11px]
                      "
                    >
                      {activeSlide.location}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* =================================================
              FLOATING COMMUNITY CARD
          ================================================== */}

          <motion.div
            initial={{
              opacity: 0,
              x: 30,
              y: 20,
            }}
            animate={{
              opacity: 1,
              x: 0,
              y: 0,
            }}
            transition={{
              duration: 0.7,
              delay: 0.75,
              ease,
            }}
            whileHover={{
              y: -5,
            }}
            className="
              absolute

              bottom-[3%]
              right-[2%]

              z-30

              hidden

              min-w-[185px]

              rounded-2xl

              border
              border-[#7FB59C]/20

              bg-[#FFFFF3]/95

              p-4

              shadow-[0_15px_40px_rgba(47,77,64,0.12)]

              backdrop-blur-md

              sm:block

              md:right-[1%]

              lg:min-w-[205px]
              lg:p-5
            "
          >
            <div className="flex items-center gap-3">
              <div
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  bg-[#DCEDE4]
                "
              >
                <span
                  className="
                    h-3
                    w-3
                    rounded-full
                    bg-[#5C9A81]
                  "
                />
              </div>

              <div>
                <p
                  className="
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-[0.12em]
                    text-[#5C9A81]
                  "
                >
                  Chattogram Forum
                </p>

                <p
                  className="
                    mt-0.5
                    text-[12px]
                    font-semibold
                    text-black
                  "
                >
                  SUST Community
                </p>
              </div>
            </div>

            <div
              className="
                mt-3
                h-px
                w-full
                bg-[#7FB59C]/20
              "
            />

            <p
              className="
                mt-3
                text-[10px]
                leading-[1.6]
                text-[#4B5563]
              "
            >
              Students, alumni and generations connected together.
            </p>
          </motion.div>

          {/* =================================================
              SLIDER CONTROLS
          ================================================== */}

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
              delay: 0.85,
              ease,
            }}
            className="
              absolute

              bottom-[4%]
              left-[7%]

              z-30

              flex
              items-center
              gap-2

              md:left-[6%]
            "
          >
            {/* Previous */}

            <motion.button
              type="button"
              onClick={handlePreviousSlide}
              whileHover={{
                scale: 1.07,
              }}
              whileTap={{
                scale: 0.93,
              }}
              aria-label="Previous image"
              className="
                flex
                h-9
                w-9
                items-center
                justify-center

                rounded-full

                border
                border-[#7FB59C]/30

                bg-[#FFFFF3]

                text-[#5C9A81]

                shadow-sm

                transition-colors
                duration-300

                hover:bg-[#DCEDE4]

                sm:h-10
                sm:w-10
              "
            >
              <HiArrowLeft className="text-[16px]" />
            </motion.button>

            {/* Next */}

            <motion.button
              type="button"
              onClick={handleNextSlide}
              whileHover={{
                scale: 1.07,
              }}
              whileTap={{
                scale: 0.93,
              }}
              aria-label="Next image"
              className="
                flex
                h-9
                w-9
                items-center
                justify-center

                rounded-full

                bg-[#7FB59C]

                text-white

                shadow-sm

                transition-colors
                duration-300

                hover:bg-[#5C9A81]

                sm:h-10
                sm:w-10
              "
            >
              <HiArrowRight className="text-[16px]" />
            </motion.button>

            {/* Indicator dots */}

            <div
              className="
                ml-1
                flex
                items-center
                gap-1.5
              "
            >
              {heroSlides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setCurrentSlide(index)}
                  aria-label={`Show ${slide.name}`}
                  className={`
                    h-[6px]
                    rounded-full
                    transition-all
                    duration-500

                    ${
                      currentSlide === index
                        ? "w-6 bg-[#5C9A81]"
                        : "w-[6px] bg-[#7FB59C]/40 hover:bg-[#7FB59C]"
                    }
                  `}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
      {heroSlides.length > 1 && <div className="flex justify-center bg-[#FFFFF3] px-5 pb-5"><button type="button" className="public-button public-button-secondary" onClick={() => setPaused((value) => !value)} aria-pressed={paused}>{paused ? "Resume slideshow" : "Pause slideshow"}</button></div>}
    </section>
  );
};

export default Hero;