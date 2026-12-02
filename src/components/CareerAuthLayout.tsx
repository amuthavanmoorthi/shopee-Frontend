import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Box,
  ChartNoAxesCombined,
  Globe2,
  MapPin,
  ShoppingBag,
  Trophy,
} from "lucide-react";
import { Button } from "./ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { Localized, useLocale } from "@/lib/locale";

export function CareerAuthLayout({
  children,
  preview,
}: {
  children: ReactNode;
  preview?: ReactNode;
}) {
  const { language, setLanguage } = useLocale();
  return (
    <Localized>
      <div className="career-auth-page">
        <header className="career-header">
          <Link
            to="/login"
            className="career-brands"
            aria-label="Shopee Logistics, Hive Capital and Dispatch Taiwan careers"
          >
            <span className="career-shopee" data-no-translate>
              <span className="career-bag">
                <ShoppingBag aria-hidden="true" />
                <b>S</b>
              </span>
              <span>
                Shopee
                <br />
                Logistics
              </span>
            </span>
            <span className="career-hive" data-no-translate>
              <Box aria-hidden="true" />
              Hive Capital
            </span>
            <span className="career-dispatch" data-no-translate>
              <MapPin aria-hidden="true" />
              Dispatch Taiwan
            </span>
          </Link>
          <nav aria-label="Careers navigation" className="career-nav">
            <a href="#careers" aria-current="page">
              Careers
            </a>
            <a href="#about-us">About Us</a>
            <a href="#benefits">Benefits</a>
            <a href="#faqs">FAQs</a>
          </nav>
          <div className="career-header-actions">
            <Button asChild className="career-join">
              <Link to="/register">
                Join Us <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </header>
        <main id="main-content">
          <section
            id="careers"
            className="career-hero"
            aria-label="Shopee Logistics careers in Taiwan"
          >
            <img
              className="career-background"
              src="/images/shopee-login-background.png"
              alt="Shopee Logistics team member with a parcel and delivery van in Taipei"
              fetchPriority="high"
            />
            <div className="career-photo-shade" aria-hidden="true" />
            <div className="career-pitch">
              <h1>
                Build Your Career
                <br />
                <span className="career-with">with </span>
                <span className="career-orange" data-no-translate>
                  Shopee Logistics
                </span>
              </h1>
              <p className="career-invitation">
                Join our team — local and international talent are welcome!
              </p>
              <div className="career-highlights" aria-label="Career benefits">
                <div>
                  <span className="career-benefit-icon">
                    <Trophy aria-hidden="true" />
                  </span>
                  <span>
                    Competitive
                    <br />
                    Benefits
                  </span>
                </div>
                <div>
                  <span className="career-benefit-icon">
                    <ChartNoAxesCombined aria-hidden="true" />
                  </span>
                  <span>
                    Career
                    <br />
                    Growth
                  </span>
                </div>
                <div>
                  <span className="career-benefit-icon">
                    <Globe2 aria-hidden="true" />
                  </span>
                  <span>
                    A Global Work
                    <br />
                    Environment
                  </span>
                </div>
              </div>
              <Button asChild className="career-explore">
                <Link to="/register">
                  Explore Opportunities <ArrowRight size={21} />
                </Link>
              </Button>
            </div>
            <div className="career-form-position">
              <section className="career-auth-card" aria-label="Account access">
                {children}
              </section>
            </div>
          </section>
          <div className="career-information">
            <section id="about-us" className="career-info-section">
              <h2>About Us</h2>
              <p>
                Your Hive Capital workforce account connects you with published
                Shopee warehouse shifts in Taiwan. Create your profile, submit
                your documents for review, and manage your registrations in one
                place.
              </p>
            </section>
            <section id="benefits" className="career-info-section">
              <h2>Your next opportunity</h2>
              <div className="career-info-grid">
                <div>
                  <h3>Know your pay</h3>
                  <p>
                    See each shift’s hourly rate and configured bonuses before
                    registering.
                  </p>
                </div>
                <div>
                  <h3>Choose your schedule</h3>
                  <p>
                    Browse published dates, warehouses and available shifts.
                  </p>
                </div>
                <div>
                  <h3>Stay organized</h3>
                  <p>
                    Review your documents, registration status and upcoming work
                    in your account.
                  </p>
                </div>
              </div>
            </section>
            <section id="faqs" className="career-info-section">
              <h2>Frequently asked questions</h2>
              <details>
                <summary>How do I get started?</summary>
                <p>
                  Create an account with your email and password, complete your
                  profile, and upload your ARC and work permit for review.
                </p>
              </details>
              <details>
                <summary>When can I register for a shift?</summary>
                <p>
                  Once your documents are approved and your profile is eligible,
                  choose an available published shift before registration
                  closes.
                </p>
              </details>
              <details>
                <summary>Where can I check my registrations?</summary>
                <p>
                  Sign in and open My shifts to see your confirmed registrations
                  and booking history.
                </p>
              </details>
            </section>
            {preview}
          </div>
        </main>
        <footer className="career-footer">
          <span data-no-translate>
            Hive Capital × Shopee Logistics · Taiwan
          </span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              className="career-language"
              onClick={() => setLanguage(language === "en" ? "zh" : "en")}
            >
              {language === "en" ? "EN / 中文" : "中文 / EN"}
            </button>
            <Link to="/login">Sign in</Link>
          </div>
        </footer>
      </div>
    </Localized>
  );
}
