"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { trackLandingEvent } from "@/components/MixpanelTracker";
import { SignupLink } from "@/components/SignupLink";
import { apiUrl } from "@/config/dashboard";

type PricingCardsProps = {
  showFuturePlans: boolean;
};

type PlanKey = "free" | "tutor" | "studio" | "academy" | "enterprise";
type PlanPrice = { monthly: number | null; yearly: number | null };
type PricingResponse = {
  currency: { code: "USD" | "GBP"; symbol: string };
  plans: Array<{
    key: "free" | "tutor";
    priceMonthly: number | null;
    priceYearly: number | null;
  }>;
};

const defaultPrices: Record<PlanKey, PlanPrice> = {
  free: { monthly: 0, yearly: 0 },
  tutor: { monthly: 19, yearly: 192 },
  studio: { monthly: 59, yearly: 590 },
  academy: { monthly: 129, yearly: 1290 },
  enterprise: { monthly: null, yearly: null },
};

const plans: Array<{
  key: PlanKey;
  label: string;
  name: string;
  audience: string;
  capacity: string;
  features: string[];
  cta: string;
  primary: boolean;
  visibleNow: boolean;
  enterprise?: boolean;
}> = [
  {
    key: "free",
    label: "Start here",
    name: "Free Tutor",
    audience: "For independent tutors starting out.",
    capacity: "10 active students · 1 staff",
    features: [
      "Student management and calendar",
      "Lessons, homework, and payments",
      "Lesson and income tracking",
    ],
    cta: "Start with Free Tutor",
    primary: true,
    visibleNow: true,
  },
  {
    key: "tutor",
    label: "More capacity",
    name: "Tutor Pro",
    audience: "For an established solo tutor.",
    capacity: "Up to 75 students · 1 staff",
    features: [
      "Everything in Free Tutor",
      "More room for your students",
      "The same tools, ready to grow",
    ],
    cta: "Choose Tutor Pro",
    primary: false,
    visibleNow: true,
  },
  {
    key: "studio",
    label: "For growing teams",
    name: "Studio",
    audience: "For a small teaching team.",
    capacity: "Up to 300 student places · 5 staff",
    features: [
      "Students, lessons, payments, and staff",
      "Up to 5 staff members",
      "Teaching teams working together",
    ],
    cta: "Choose Studio",
    primary: false,
    visibleNow: false,
  },
  {
    key: "academy",
    label: "For established schools",
    name: "Academy",
    audience: "For a growing school operation.",
    capacity: "Up to 1,000 student places · 25 staff",
    features: [
      "Multiple teams and centralized management",
      "Up to 25 staff members",
      "More complex school operations",
    ],
    cta: "Choose Academy",
    primary: false,
    visibleNow: false,
  },
  {
    key: "enterprise",
    label: "Tailored for you",
    name: "Enterprise",
    audience: "For organizations that need a tailored rollout.",
    capacity: "Custom limits and onboarding",
    features: [
      "All Cohora capabilities",
      "Custom integrations",
      "Dedicated onboarding",
    ],
    cta: "Talk to us",
    primary: false,
    visibleNow: false,
    enterprise: true,
  },
];

export function PricingCards({ showFuturePlans }: PricingCardsProps) {
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");
  const [currency, setCurrency] = useState({ code: "USD", symbol: "$" });
  const [planPrices, setPlanPrices] = useState(defaultPrices);
  const visiblePlans = plans.filter(
    (plan) => plan.visibleNow || showFuturePlans,
  );

  useEffect(() => {
    const controller = new AbortController();
    const hints = new URLSearchParams();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone) hints.set("timezone", timezone);
    if (navigator.language) hints.set("language", navigator.language);

    void fetch(`${apiUrl}/api/v1/public/localization/pricing?${hints}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load localized pricing");
        return (await response.json()) as PricingResponse;
      })
      .then((pricing) => {
        if (
          !pricing.currency ||
          (pricing.currency.code !== "USD" &&
            pricing.currency.code !== "GBP") ||
          typeof pricing.currency.symbol !== "string" ||
          !Array.isArray(pricing.plans)
        ) {
          return;
        }

        const publicPrices = Object.fromEntries(
          pricing.plans
            .filter(
              (plan) =>
                (plan.key === "free" || plan.key === "tutor") &&
                (typeof plan.priceMonthly === "number" ||
                  plan.priceMonthly === null) &&
                (typeof plan.priceYearly === "number" ||
                  plan.priceYearly === null),
            )
            .map((plan) => [
              plan.key,
              { monthly: plan.priceMonthly, yearly: plan.priceYearly },
            ]),
        ) as Partial<Record<"free" | "tutor", PlanPrice>>;

        setCurrency(pricing.currency);
        setPlanPrices((current) => ({ ...current, ...publicPrices }));
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          // The USD defaults remain available if the public API is temporarily unavailable.
          console.warn("Could not load localized pricing", error);
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <>
      <PricingViewedTracker />
      <div className="pricing-interval" aria-label="Billing interval">
        <button
          type="button"
          className={interval === "monthly" ? "active" : ""}
          onClick={() => {
            setInterval("monthly");
            trackLandingEvent("landing_billing_interval_selected", {
              interval: "monthly",
            });
          }}
        >
          Monthly
        </button>
        <button
          type="button"
          className={interval === "yearly" ? "active" : ""}
          onClick={() => {
            setInterval("yearly");
            trackLandingEvent("landing_billing_interval_selected", {
              interval: "yearly",
            });
          }}
        >
          Yearly
        </button>
      </div>
      <div className="pricing-grid">
        {visiblePlans.map((plan) => {
          const planPrice = planPrices[plan.key];
          const billedAmount =
            interval === "yearly" ? planPrice.yearly : planPrice.monthly;
          const effectiveMonthlyPrice =
            interval === "yearly" && billedAmount !== null
              ? billedAmount / 12
              : billedAmount;
          const price =
            effectiveMonthlyPrice === null
              ? "Custom"
              : `${currency.symbol}${Number.isInteger(effectiveMonthlyPrice) ? effectiveMonthlyPrice : effectiveMonthlyPrice.toFixed(2)}`;
          return (
            <article
              className={`price-card${plan.primary ? " price-card-primary" : ""}`}
              key={plan.name}
            >
              <p className="plan-label">{plan.label}</p>
              <h3>{plan.name}</h3>
              <p className="plan-for">{plan.audience}</p>
              <p className="price">
                <strong>{price}</strong>
                {effectiveMonthlyPrice !== null ? <span>/month</span> : null}
              </p>
              {interval === "yearly" &&
              billedAmount !== null &&
              billedAmount > 0 ? (
                <p className="annual-billing-note">
                  {currency.symbol}
                  {billedAmount} billed yearly
                </p>
              ) : null}
              <p className="capacity">{plan.capacity}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={16} /> {feature}
                  </li>
                ))}
              </ul>
              {plan.enterprise ? (
                <a
                  className={`button${plan.primary ? "" : " button-outline"}`}
                  href="mailto:sales@cohora.org"
                  onClick={() => {
                    trackLandingEvent("sales_contacted", {
                      plan: plan.name,
                      interval,
                    });
                  }}
                >
                  {plan.cta}
                </a>
              ) : (
                <SignupLink
                  className={`button${plan.primary ? "" : " button-outline"}`}
                  analyticsSource="pricing_plan_card"
                  analyticsProperties={{ plan: plan.name, interval }}
                  onClick={() => {
                    trackLandingEvent("landing_plan_selected", {
                      plan: plan.name,
                      interval,
                    });
                  }}
                >
                  {plan.cta} <ArrowRight size={17} />
                </SignupLink>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}

function PricingViewedTracker() {
  useEffect(() => {
    trackLandingEvent("landing_pricing_viewed");
  }, []);
  return null;
}
