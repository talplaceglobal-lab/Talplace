"use client";

import { useEffect, useState } from "react";
import {
    ArrowRight,
    BedDouble,
    Building2,
    CheckCircle2,
    Home,
    MapPin,
    Sparkles,
    Trees,
} from "lucide-react";

const promotions = [
    {
        label: "FEATURED PROPERTY",
        title: "Find your dream home",
        description: "Verified homes in prime locations",
        location: "Lagos, Nigeria",
        price: "From ₦5M",
        badge: "EXPLORE",
        image:
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=500&q=85",
        icon: Home,
    },
    {
        label: "LUXURY LIVING",
        title: "Beautiful homes await",
        description: "Premium apartments & duplexes",
        location: "Victoria Island",
        price: "From ₦25M",
        badge: "VIEW HOMES",
        image:
            "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=500&q=85",
        icon: Building2,
    },
    {
        label: "SMART INVESTMENT",
        title: "Own your next property",
        description: "Land & plots in growing locations",
        location: "Lekki, Lagos",
        price: "From ₦10M",
        badge: "DISCOVER",
        image:
            "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=500&q=85",
        icon: Trees,
    },
    {
        label: "READY TO MOVE IN",
        title: "Your perfect space",
        description: "Comfortable homes for every lifestyle",
        location: "Abuja, Nigeria",
        price: "From ₦3M",
        badge: "FIND YOUR HOME",
        image:
            "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=500&q=85",
        icon: BedDouble,
    },
];

export default function RealEstatePromoBanner() {
    const [current, setCurrent] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrent((prev) => (prev + 1) % promotions.length);
        }, 4500);

        return () => clearInterval(interval);
    }, []);

    const promotion = promotions[current];

    return (
        <section className="w-full overflow-hidden border ">
            <div className="flex h-[82px] w-full items-center">

                {/* ==================================================
                    LEFT — BRAND / POP ANIMATION
                ================================================== */}

                <div className="relative z-20 flex h-full shrink-0 items-center px-5 sm:px-8">

                    {/* soft glow behind logo */}
                    <div className="absolute left-1/2 top-1/2 h-12 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-xl animate-logo-glow" />

                    <div className="relative flex items-center gap-2 animate-logo-pop">

                        {/* LOGO ICON */}
                        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">

                            <a
                                href="/"
                                className="flex shrink-0 items-center"
                            >
                                <img
                                    src="/logo.png"
                                    alt="TalPlace"
                                    className="h-12 w-auto object-contain xl:h-18"
                                />
                            </a>
                        </div>

                      

                    </div>
                </div>


                {/* ==================================================
                    MIDDLE — SLIDING PROMOTION
                ================================================== */}

                <div className="relative flex h-full min-w-0 flex-1 items-center overflow-hidden">

                    {/* BACKGROUND */}
                    <div className="absolute inset-0 " />

                    {/* BACKGROUND LIGHT */}
                    <div className="absolute inset-y-0 left-0 w-32 bg-white/5 blur-2xl" />

                    {/* FLOATING OBJECTS */}

                    <div className="absolute left-[8%] top-2 h-2 w-2 rounded-full bg-gray-700 animate-promo-float" />

                    <div className="absolute left-[25%] bottom-3 h-1.5 w-1.5 rounded-full bg-[#c9a103] animate-promo-float-delay" />

                    <div className="absolute right-[28%] top-3 h-2 w-2 rounded-full bg-gray-700 animate-promo-float-slow" />

                    <div className="absolute right-[10%] bottom-2 h-1 w-1 rounded-full bg-gray-700 animate-promo-float" />


                    {/* SLIDING CONTENT */}

                    <div
                        key={current}
                        className="relative z-10 flex w-full items-center justify-center gap-3 px-3 animate-promo-content"
                    >

                        {/* LABEL */}

                        <div className="hidden items-center gap-1.5 sm:flex">

                            <Sparkles
                                size={14}
                                className="shrink-0 text-[#dab212] animate-sparkle"
                            />

                            <span className="whitespace-nowrap text-[10px] font-extrabold tracking-wide text-[#cfa90f]">
                                {promotion.label}
                            </span>

                        </div>


                        {/* DIVIDER */}

                        <div className="hidden h-5 w-px bg-white/25 sm:block" />


                        {/* MAIN TEXT */}

                        <div className="min-w-0 text-center sm:text-left">

                            <p className="truncate text-[12px] font-extrabold text-black sm:text-[14px]">
                                {promotion.title}
                            </p>

                            <p className="hidden truncate text-[10px] text-gray-700 sm:block">
                                {promotion.description}
                            </p>

                        </div>


                        {/* BADGE */}

                        <span className="shrink-0 rounded-md bg-white px-3 py-1.5 text-[9px] font-extrabold text-[#caa607] shadow-sm sm:text-[10px]">
                            {promotion.badge}
                        </span>


                        {/* IMAGE */}

                        <div className="relative hidden h-[62px] w-[100px] shrink-0 overflow-hidden rounded-lg border-2 border-white/30 shadow-lg sm:block">

                            <img
                                src={promotion.image}
                                alt=""
                                className="h-full w-full object-cover"
                            />

                            <div className="absolute inset-0 animate-promo-shine bg-gradient-to-r from-transparent via-white/30 to-transparent" />

                        </div>


                        {/* PROPERTY DETAILS */}

                        <div className="hidden items-center gap-2 lg:flex">

                            <div className="flex items-center gap-1 text-[10px] text-black">

                                <MapPin
                                    size={13}
                                    className="text-[#b69504]"
                                />

                                {promotion.location}

                            </div>

                            <div className="h-4 w-px bg-white/25" />

                            <span className="whitespace-nowrap text-[11px] font-bold text-black">
                                {promotion.price}
                            </span>

                        </div>


                        {/* ARROW */}

                        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 sm:flex">

                            <ArrowRight
                                size={15}
                                className="text-black"
                            />

                        </div>

                    </div>

                </div>


                {/* ==================================================
                    RIGHT — CONTACT / POP ANIMATION
                ================================================== */}

                <div className="relative z-20 flex h-full shrink-0 flex-col items-center justify-center overflow-hidden px-4 sm:px-8">

                    {/* animated glow */}
                    <div className="absolute inset-0 bg-white/5 animate-number-glow" />

                    {/* little decorative circle */}
                    <div className="absolute -right-4 -top-4 h-12 w-12 rounded-full border border-white/10 animate-number-orbit" />

                    <div className="relative flex flex-col items-center justify-center animate-number-pop">

                        {/* TRUSTED */}

                        <div className="flex items-center gap-1.5">

                            <CheckCircle2
                                size={13}
                                className="text-black animate-check-pop"
                            />

                            <span className="whitespace-nowrap text-[10px] font-medium text-black sm:text-[11px]">
                                Trusted Properties
                            </span>

                        </div>


                        {/* PHONE */}

                        <span className="mt-1 whitespace-nowrap text-[12px] font-extrabold tracking-wide text-black sm:text-[14px] animate-phone-pulse">
                            0800 HOME 123
                        </span>

                    </div>

                </div>

            </div>
        </section>
    );
}