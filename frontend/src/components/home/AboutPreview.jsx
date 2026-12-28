import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi";

const AboutPreview = () => {
  const ease = [0.22, 1, 0.36, 1];


  return (
    <section
      className="
        relative
        overflow-hidden
        bg-[#FFFFF3]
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
      {/* Background decoration */}
      <div
        className="
          pointer-events-none
          absolute
          -right-32
          top-10
          h-[350px]
          w-[350px]
          rounded-full
          bg-[#7FB59C]/[0.06]
          blur-[80px]
        "
      />

      <div className="relative mx-auto max-w-[1400px]">
        {/* =========================================
            SECTION LABEL
        ========================================== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease }}
          className="mb-5 flex items-center gap-3"
        >
          <motion.span
            initial={{ width: 0 }}
            whileInView={{ width: 38 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.7,
              delay: 0.15,
              ease,
            }}
            className="h-[2px] bg-[#7FB59C]"
          />

          <p
            className="
              text-[11px]
              font-semibold
              uppercase
              tracking-[0.2em]
              text-[#5C9A81]

              sm:text-[12px]
            "
          >
            Who We Are
          </p>
        </motion.div>

        {/* =========================================
            TOP CONTENT
        ========================================== */}
        <div
          className="
            grid
            gap-8

            lg:grid-cols-[1fr_0.85fr]
            lg:items-end
            lg:gap-16
          "
        >
          {/* Heading */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.7,
              ease,
            }}
          >
            <h2
              className="
                max-w-[720px]

                text-[36px]
                font-bold
                leading-[1.08]
                tracking-[-0.035em]
                text-black

                sm:text-[44px]

                md:text-[50px]

                lg:text-[56px]

                xl:text-[62px]
              "
            >
              More Than a Forum.
              <br />

              <span className="text-[#5C9A81]">
                A Community That Connects.
              </span>
            </h2>
          </motion.div>

          {/* Description */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.7,
              delay: 0.12,
              ease,
            }}
          >
            <p
              className="
                max-w-[560px]
                text-[14px]
                leading-[1.9]
                text-[#4B5563]

                sm:text-[15px]

                lg:text-[16px]
              "
            >
              Chattogram Forum, SUST brings together current students,
              alumni, advisors and generations of our community. It is a
              place to stay connected, share experiences, celebrate
              achievements and preserve the history of the forum.
            </p>

            <motion.div
              className="mt-6 inline-block"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
            >
              <Link
                to="/about"
                className="
                  group
                  inline-flex
                  items-center
                  gap-2

                  text-[14px]
                  font-semibold
                  text-[#5C9A81]
                "
              >
                Discover Our Story

                <HiArrowRight
                  className="
                    text-[17px]
                    transition-transform
                    duration-300

                    group-hover:translate-x-1
                  "
                />
              </Link>

              <div
                className="
                  mt-1
                  h-[1px]
                  w-full
                  origin-left
                  bg-[#7FB59C]
                  transition-transform
                  duration-300
                  group-hover:scale-x-110
                "
              />
            </motion.div>
          </motion.div>
        </div>

       

               
      </div>
    </section>
  );
};

export default AboutPreview;