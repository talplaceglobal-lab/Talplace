"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Search,
  MapPin,
  Menu,
  X,
  Bell,
  UserRound,
  Headset,
  Moon,
  Sun,
  User,
  Plus,
  ChevronDown,
  ChevronLeft,
  Home,
  BadgeCheck,
  Sparkles,
  Users,
  Map,
  LogOut,
  LocateFixed,
  MessageCircle,
  Building2,
  CalendarDays,
  BellRing,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMessages } from "@/app/(website)/messages/MessageContext";

/* =========================================================
   LOCATION DROPDOWN
========================================================= */

function LocationDropdown({
  selectedLocation,
  setSelectedLocation,
  onClose,
  mode = "dropdown",
}) {
  const [search, setSearch] = useState("");
  const [view, setView] = useState("states");
  const [selectedState, setSelectedState] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [locations, setLocations] = useState([]);
  const [locationsLoading, setLocationsLoading] = useState(true);

  const apiUrl = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
  ).replace(/\/+$/, "");

  useEffect(() => {
    let cancelled = false;

    const loadLocations = async () => {
      setLocationsLoading(true);

      try {
        const response = await fetch(`${apiUrl}/api/properties/locations`);
        if (!response.ok) {
          throw new Error(`Locations request failed: ${response.status}`);
        }

        const data = await response.json();
        if (!data.success || !Array.isArray(data.states)) {
          throw new Error(data.message || "Invalid locations response.");
        }

        const normalized = data.states
          .map((item) => ({
            state: String(item.name || item.state || "").trim(),
            cities: Array.isArray(item.cities)
              ? item.cities.map((city) => String(city).trim()).filter(Boolean)
              : [],
          }))
          .filter((item) => item.state && item.cities.length);

        if (!cancelled) setLocations(normalized);
      } catch (error) {
        console.error("Unable to load property locations:", error);
        if (!cancelled) {
          setLocations([]);
          setLocationError(
            "Property locations could not be loaded. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLocationsLoading(false);
      }
    };

    loadLocations();

    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  const currentState = useMemo(
    () => locations.find((item) => item.state === selectedState),
    [locations, selectedState]
  );

  const normalizedSearch = search.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedSearch) return [];

    const results = [];

    locations.forEach((state) => {
      if (state.state.toLowerCase().includes(normalizedSearch)) {
        results.push({
          type: "state",
          state: state.state,
          label: state.state,
        });
      }

      state.cities.forEach((city) => {
        if (city.toLowerCase().includes(normalizedSearch)) {
          results.push({
            type: "city",
            state: state.state,
            city,
            label: `${city}, ${state.state}`,
          });
        }
      });
    });

    return results.slice(0, 15);
  }, [locations, normalizedSearch]);

  const popularLocations = useMemo(
    () =>
      locations
        .flatMap((state) =>
          state.cities.map((city) => ({
            state: state.state,
            city,
            label: `${city}, ${state.state}`,
          }))
        )
        .slice(0, 8),
    [locations]
  );

  const handleStateSelect = (state) => {
    setSelectedState(state.state);
    setSearch("");
    setView("lgas");
  };

  const handleCitySelect = (city, state = selectedState) => {
    setSelectedLocation({
      country: "Nigeria",
      state,
      lga: "",
      city,
      area: "",
    });

    onClose();
  };

  const handlePopularSelect = (location) => {
    handleCitySelect(location.city, location.state);
  };

  const handleSearchResult = (result) => {
    if (result.type === "state") {
      const state = locations.find(
        (item) => item.state === result.state
      );

      if (state) handleStateSelect(state);
      return;
    }

    if (result.type === "city") {
      handleCitySelect(result.city, result.state);
    }
  };

  const goBack = () => {
    setSearch("");
    setView("states");
    setSelectedState(null);
  };

  const getTitle = () => {
    if (view === "states") return "Where are you looking?";
    return selectedState || "Choose a location";
  };

  const getSubtitle = () => {
    if (view === "states") {
      return "Search or select a location to explore properties";
    }

    return `Choose a city in ${selectedState}`;
  };

  // CURRENT LOCATION: coordinates -> reverse geocoding -> backend locations
  const handleUseCurrentLocation = async () => {
    setLocationError("");

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        "Your browser does not support location detection. Please select a location manually."
      );
      return;
    }

    setIsLocating(true);

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });

      const { latitude, longitude } = position.coords;
      const params = new URLSearchParams({
        format: "jsonv2",
        lat: String(latitude),
        lon: String(longitude),
        zoom: "10",
        addressdetails: "1",
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
        { headers: { Accept: "application/json" } }
      );

      if (!response.ok) {
        throw new Error("Unable to identify your current location. Please try again.");
      }

      const data = await response.json();
      const address = data.address || {};

      if (
        address.country_code?.toLowerCase() !== "ng" &&
        address.country?.toLowerCase() !== "nigeria"
      ) {
        throw new Error(
          "Your detected location is outside Nigeria. Please select a Nigerian location manually."
        );
      }

      const detectedState = (
        address.state ||
        address.state_district ||
        ""
      ).trim();

      const detectedCity = (
        address.city ||
        address.town ||
        address.village ||
        address.municipality ||
        address.suburb ||
        address.neighbourhood ||
        ""
      ).trim();

      const normalize = (value) =>
        String(value || "").trim().toLowerCase();

      const matchedState = locations.find(
        (item) => normalize(item.state) === normalize(detectedState)
      );

      if (!matchedState) {
        throw new Error(
          `We detected ${detectedState || "your location"}, but no available property listings were found for that state. Please select a location manually.`
        );
      }

      const matchedCity = matchedState.cities.find(
        (city) => normalize(city) === normalize(detectedCity)
      );

      setSelectedLocation({
        country: "Nigeria",
        state: matchedState.state,
        lga: "",
        city: matchedCity || "",
        area: "",
      });

      onClose();
    } catch (error) {
      let message =
        error.message ||
        "Unable to detect your location. Please select it manually.";

      if (error.code === 1) {
        message =
          "Location permission was denied. Allow location access in your browser or select a location manually.";
      } else if (error.code === 2) {
        message =
          "Your current location could not be determined. Please try again.";
      } else if (error.code === 3) {
        message = "Location detection timed out. Please try again.";
      }

      setLocationError(message);
    } finally {
      setIsLocating(false);
    }
  };
  return (
    <div
      className={`
        ${mode === "drawer"
          ? "relative w-full min-w-0"
          : "absolute right-0 top-full z-[100] mt-3 w-[540px] max-w-[calc(100vw-24px)]"
        }
        overflow-hidden rounded-3xl border border-gray-200
        bg-white shadow-[0_20px_60px_rgba(0,0,0,0.14)]
        transition-colors duration-300
        dark:border-gray-700 dark:bg-gray-900
        dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)]
      `}
    >
      {/* HEADER */}
      <div className="border-b border-gray-100 bg-white px-6 pb-5 pt-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start gap-3">
          {view !== "states" && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-xl font-semibold tracking-tight text-[#0B315E] dark:text-gray-100">
              {getTitle()}
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {getSubtitle()}
            </p>
          </div>
        </div>

        {/* SEARCH */}
        <div className="relative mt-5">
          <Search
            size={19}
            strokeWidth={1.8}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search available states and cities..."
            aria-label="Search Nigerian locations"
            className="h-[50px] w-full rounded-2xl border border-gray-200 bg-gray-50 pl-11 pr-10 text-sm text-gray-800 outline-none transition-all placeholder:text-gray-400 focus:border-[#0B315E] focus:bg-white focus:ring-4 focus:ring-[#0B315E]/5 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:bg-gray-800"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-h-[500px] overflow-y-auto px-5 py-5">
        {normalizedSearch ? (
          searchResults.length > 0 ? (
            <>
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-gray-400">
                  Search results
                </p>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {searchResults.length} found
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1">
                {searchResults.map((result, index) => (
                  <button
                    key={`${result.label}-${index}`}
                    type="button"
                    onClick={() => handleSearchResult(result)}
                    className="group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-[#F5F8FB] dark:hover:bg-gray-800"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4F8] text-[#0B315E] group-hover:bg-[#0B315E] group-hover:text-white dark:bg-gray-800 dark:text-[#E7C85A] dark:group-hover:bg-[#C9A227] dark:group-hover:text-gray-950">
                      {result.type === "state" ? (
                        <Map size={17} />
                      ) : (
                        <MapPin size={17} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                        {result.label}
                      </p>
                      <p className="mt-0.5 text-xs capitalize text-gray-400 dark:text-gray-500">
                        {result.type}
                      </p>
                    </div>

                    <ChevronDown
                      size={16}
                      className="-rotate-90 shrink-0 text-gray-300 dark:text-gray-600"
                    />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="px-5 py-14 text-center">
              <MapPin
                size={25}
                className="mx-auto text-gray-300 dark:text-gray-600"
              />
              <p className="mt-4 text-sm font-semibold text-gray-700 dark:text-gray-200">
                No locations found
              </p>
              <p className="mx-auto mt-1 max-w-[280px] text-xs leading-5 text-gray-400 dark:text-gray-500">
                Try searching for another state or city with available property listings.
              </p>
            </div>
          )
        ) : (
          <>
            {/* CURRENT LOCATION AND POPULAR LOCATIONS */}
            {!locationsLoading && !locationError && view === "states" && locations.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isLocating}
                  className="group flex w-full items-center gap-4 rounded-2xl border border-[#C9A227]/20 bg-[#FCF8EC] p-4 text-left transition hover:border-[#C9A227]/40 hover:bg-[#FAF3DD] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#C9A227]/30 dark:bg-[#C9A227]/10 dark:hover:bg-[#C9A227]/15"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C9A227] text-white shadow-sm">
                    {isLocating ? (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : (
                      <LocateFixed size={19} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0B315E] dark:text-[#E7C85A]">
                      {isLocating
                        ? "Detecting your location..."
                        : "Use my current location"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {isLocating
                        ? "Finding your state, LGA and city"
                        : "Find properties close to where you are"}
                    </p>
                  </div>

                  {!isLocating && (
                    <ChevronDown
                      size={17}
                      className="-rotate-90 text-[#C9A227]"
                    />
                  )}
                </button>

                {locationError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                  >
                    {locationError}
                  </div>
                )}

                <div className="mt-7">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                        Popular locations
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                        Explore available property locations
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {popularLocations.map((location) => (
                      <button
                        key={location.label}
                        type="button"
                        onClick={() => handlePopularSelect(location)}
                        className="group flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#0B315E]/10 hover:bg-white hover:shadow-sm dark:border-gray-800 dark:bg-gray-800/70 dark:hover:bg-gray-800"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#C9A227] shadow-sm dark:bg-gray-700">
                          <MapPin size={16} />
                        </div>
                        <span className="truncate text-sm font-medium text-gray-700 group-hover:text-[#0B315E] dark:text-gray-200 dark:group-hover:text-[#E7C85A]">
                          {location.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {locationsLoading && (
              <div className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-8 text-center dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Loading available property locations...
                </p>
              </div>
            )}

            {!locationsLoading && locationError && (
              <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-5 text-center dark:border-red-900/40 dark:bg-red-950/20">
                <p className="text-sm text-red-700 dark:text-red-300">
                  {locationError}
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-3 text-sm font-semibold text-[#0B315E] underline dark:text-[#E7C85A]"
                >
                  Retry
                </button>
              </div>
            )}

            {!locationsLoading && !locationError && locations.length === 0 && (
              <div className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-8 text-center dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  No property locations are currently available.
                </p>
              </div>
            )}
            {/* STATES */}
            {!locationsLoading && !locationError && view === "states" && locations.length > 0 && (
              <div className="mt-7">
                <div className="mb-3 flex items-end justify-between px-1">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                      All states
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                      Select a state with available property listings
                    </p>
                  </div>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                    {locations.length} states
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  {locations.map((state) => (
                    <button
                      key={state.state}
                      type="button"
                      onClick={() => handleStateSelect(state)}
                      className="group flex items-center justify-between rounded-xl px-3.5 py-3 text-left transition hover:bg-[#F5F8FB] dark:hover:bg-gray-800"
                    >
                      <span className="text-sm font-medium text-gray-700 group-hover:text-[#0B315E] dark:text-gray-200 dark:group-hover:text-[#E7C85A]">
                        {state.state}
                      </span>
                      <ChevronDown
                        size={15}
                        className="-rotate-90 text-gray-300 dark:text-gray-600"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

                        {/* CITIES FROM BACKEND */}
            {view === "lgas" && currentState && (
              <div>
                <div className="mb-4 flex items-end justify-between px-1">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                      Available cities
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                      Select a city in {selectedState}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                    {currentState.cities.length} cities
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {currentState.cities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handleCitySelect(city)}
                      className="group flex min-h-[64px] items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 px-3 py-3 text-left transition-all hover:border-[#0B315E]/10 hover:bg-white hover:shadow-sm dark:border-gray-800 dark:bg-gray-800/70 dark:hover:bg-gray-800"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0B315E] shadow-sm dark:bg-gray-700 dark:text-[#E7C85A]">
                        <MapPin size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-700 group-hover:text-[#0B315E] dark:text-gray-200 dark:group-hover:text-[#E7C85A]">
                          {city}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-gray-400 dark:text-gray-500">
                          {selectedState}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* FOOTER */}
      {!normalizedSearch && view === "states" && (
        <div className="border-t border-gray-100 bg-gray-50/70 px-6 py-3 dark:border-gray-800 dark:bg-gray-800/60">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
              Search across Nigeria
            </p>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0B315E] dark:text-[#E7C85A]">
              <MapPin size={12} />
              Nigeria
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/* =========================================================
   NOTIFICATION DROPDOWN — LIGHT & DARK MODE
========================================================= */

const NotificationDropdown = ({
  notifications,
  onRead,
  onMarkAllRead,
}) => {
  const unreadCount = notifications.filter(
    (item) => item.unread
  ).length;

  const getIcon = (type) => {
    if (type === "property") {
      return <Building2 size={17} />;
    }

    if (type === "message") {
      return <MessageCircle size={17} />;
    }

    if (type === "inspection") {
      return <CalendarDays size={17} />;
    }

    return <BellRing size={17} />;
  };

  return (
    <div
      className="
        absolute right-0 top-full z-[200] mt-3
        w-[390px] max-w-[calc(100vw-24px)]
        overflow-hidden rounded-2xl
        border border-gray-200 dark:border-slate-700
        bg-white dark:bg-[#131e30]
        shadow-[0_20px_60px_rgba(0,0,0,0.15)]
        dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)]
      "
    >
      {/* HEADER */}
      <div className="border-b border-gray-100 px-5 py-4 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#034361] dark:text-white">
              Notifications
            </h3>

            <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-400">
              Stay updated with your activity
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="
                shrink-0 rounded-full px-2.5 py-1
                text-xs font-semibold
                text-[#034361] transition
                hover:bg-[#034361]/10 hover:text-[#C9A227]
                dark:text-[#e4c45c]
                dark:hover:bg-[#c9a227]/15
              "
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* NOTIFICATION LIST */}
      <div className="max-h-[420px] overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map((notification) => (
            <button
              key={notification.id}
              type="button"
              onClick={() => onRead(notification.id)}
              className={`
                flex w-full gap-3 border-b
                border-gray-100 px-5 py-4
                text-left transition
                dark:border-slate-700
                hover:bg-[#F8FAFB]
                dark:hover:bg-slate-800
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-inset
                focus-visible:ring-[#c9a227]
                ${notification.unread
                  ? "bg-[#FBF7E8]/70 dark:bg-[#332b17]/60"
                  : "bg-white dark:bg-[#131e30]"
                }
              `}
            >
              {/* NOTIFICATION ICON */}
              <div
                className="
                  flex h-10 w-10 shrink-0
                  items-center justify-center rounded-xl
                  bg-[#EEF4F8] text-[#034361]
                  dark:bg-slate-800 dark:text-[#e4c45c]
                "
              >
                {getIcon(notification.type)}
              </div>

              {/* NOTIFICATION CONTENT */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`
                      text-sm
                      ${notification.unread
                        ? "font-bold text-gray-800 dark:text-white"
                        : "font-semibold text-gray-700 dark:text-slate-200"
                      }
                    `}
                  >
                    {notification.title}
                  </p>

                  {notification.unread && (
                    <span
                      className="
                        mt-1 h-2 w-2 shrink-0
                        rounded-full bg-[#C9A227]
                      "
                      aria-label="Unread notification"
                    />
                  )}
                </div>

                <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-slate-400">
                  {notification.message}
                </p>

                <p className="mt-2 text-[11px] font-medium text-gray-400 dark:text-slate-500">
                  {notification.time}
                </p>
              </div>
            </button>
          ))
        ) : (
          /* EMPTY STATE */
          <div className="bg-white px-6 py-12 text-center dark:bg-[#131e30]">
            <Bell
              size={28}
              className="mx-auto text-gray-300 dark:text-slate-600"
            />

            <p className="mt-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
              No notifications
            </p>

            <p className="mt-1 text-xs text-gray-400 dark:text-slate-400">
              You're all caught up.
            </p>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="border-t border-gray-100 bg-gray-50/70 p-3 dark:border-slate-700 dark:bg-[#0b1220]">
        <Link
          href="/notifications"
          className="
            flex items-center justify-center gap-2
            rounded-xl py-2.5 text-xs font-bold
            text-[#034361] transition
            hover:bg-white
            dark:text-[#e4c45c]
            dark:hover:bg-slate-800
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[#c9a227]
          "
        >
          View all notifications
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
};


/* =========================================================
   MESSAGE DROPDOWN — LIGHT & DARK MODE
========================================================= */
const MessageDropdown = ({
  messages,
  onRead,
  onMarkAllRead,
  onClose,
}) => {
  const {
    conversations,
    markAsRead,
    markAllAsRead,
  } = useMessages();

  const visibleMessages = messages ?? conversations;

  const handleRead = onRead ?? markAsRead;
  const handleMarkAllRead = onMarkAllRead ?? markAllAsRead;

  const unreadCount = visibleMessages.filter(
    (item) => item.unread
  ).length;

  return (
    <div
      className="
        absolute right-0 top-full z-[200] mt-3
        w-[410px] max-w-[calc(100vw-24px)]
        overflow-hidden rounded-2xl
        border border-gray-200 dark:border-slate-700
        bg-white dark:bg-[#131e30]
        shadow-[0_20px_60px_rgba(0,0,0,0.15)]
        dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)]
      "
    >
      {/* HEADER */}
      <div className="border-b border-gray-100 px-5 py-4 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#034361] dark:text-white">
              Messages
            </h3>

            <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-400">
              Conversations with property professionals
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="
                shrink-0 rounded-full bg-[#034361]/10 px-2.5 py-1
                text-[10px] font-bold text-[#034361]
                transition hover:bg-[#034361]/15
                dark:bg-[#c9a227]/15 dark:text-[#e4c45c]
                dark:hover:bg-[#c9a227]/25
              "
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* MESSAGE LIST */}
      <div className="max-h-[420px] overflow-y-auto">
        {visibleMessages.length > 0 ? (
          visibleMessages.map((conversation) => {
            const latestMessage =
              conversation.lastMessage ??
              conversation.messages?.at(-1)?.message ??
              conversation.message ??
              "No messages yet";

            return (
              <Link
                key={conversation.id}
                href={`/messages/${conversation.id}`}
                onClick={() => {
                  handleRead(conversation.id);
                  onClose?.();
                }}
                className={`
                  flex w-full gap-3 border-b px-5 py-4
                  text-left transition
                  border-gray-50 dark:border-slate-700
                  hover:bg-[#F8FAFB] dark:hover:bg-slate-800
                  ${conversation.unread
                    ? "bg-[#FBF7E8]/70 dark:bg-[#332b17]/60"
                    : "bg-white dark:bg-[#131e30]"
                  }
                `}
              >
                {/* AVATAR */}
                <div
                  className="
                    flex h-11 w-11 shrink-0 items-center
                    justify-center rounded-full bg-[#034361]
                    text-xs font-bold text-white
                  "
                >
                  {conversation.avatar ||
                    conversation.name?.charAt(0) ||
                    "U"}
                </div>

                {/* MESSAGE CONTENT */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`
                        truncate text-sm
                        ${conversation.unread
                          ? "font-bold text-gray-800 dark:text-white"
                          : "font-semibold text-gray-700 dark:text-slate-200"
                        }
                      `}
                    >
                      {conversation.name}
                    </p>

                    <span className="shrink-0 text-[10px] text-gray-400 dark:text-slate-500">
                      {conversation.time}
                    </span>
                  </div>

                  <p className="mt-0.5 text-[11px] font-medium text-[#C9A227] dark:text-[#e4c45c]">
                    {conversation.role}
                  </p>

                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-slate-400">
                    {latestMessage}
                  </p>

                  {conversation.unread && (
                    <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-[#034361] dark:text-[#e4c45c]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#034361] dark:bg-[#c9a227]" />
                      New message
                    </div>
                  )}
                </div>
              </Link>
            );
          })
        ) : (
          <div className="bg-white px-6 py-12 text-center dark:bg-[#131e30]">
            <MessageCircle
              size={28}
              className="mx-auto text-gray-300 dark:text-slate-600"
            />

            <p className="mt-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
              No messages
            </p>

            <p className="mt-1 text-xs text-gray-400 dark:text-slate-400">
              Your conversations will appear here.
            </p>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="border-t border-gray-100 bg-gray-50/70 p-3 dark:border-slate-700 dark:bg-[#0b1220]">
        <Link
          href="/messages"
          onClick={() => onClose?.()}
          className="
            flex items-center justify-center gap-2
            rounded-xl py-2.5 text-xs font-bold
            text-[#034361] transition hover:bg-white
            dark:text-[#e4c45c] dark:hover:bg-slate-800
          "
        >
          View all messages
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
};


/* =========================================================
   HOMEBAZE NAVBAR — RESPONSIVE + DARK MODE
========================================================= */



export default function Navbar() {
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [locationDrawerOpen, setLocationDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState("");
  const [desktopSearchQuery, setDesktopSearchQuery] = useState("");

  // AUTHENTICATION STATES
  const [user, setUser] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState({
    country: "Nigeria",
    state: "",
    lga: "",
    city: "",
    area: "",
  });



  const LOCATION_STORAGE_KEY = "talplace-selected-location";

  const handleLocationChange = (nextLocation) => {
    setSelectedLocation(nextLocation);

    try {
      localStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify(nextLocation)
      );
    } catch (error) {
      console.error("Unable to save selected location:", error);
    }

    window.dispatchEvent(
      new CustomEvent("talplace:location-change", {
        detail: nextLocation,
      })
    );
  };


  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const unreadNotificationCount = notifications.filter(
    (notification) => notification.unread
  ).length;

  const {
    conversations,
    loading: messagesLoading,
    loadError: messagesLoadError,
    refreshConversations,
    markAsRead,
    markAllAsRead,
  } = useMessages();

  // REFS
  const mobileNotificationRef = useRef(null);
  const mobileMessageRef = useRef(null);
  const desktopNotificationRef = useRef(null);
  const desktopMessageRef = useRef(null);
  const mobileLocationRef = useRef(null);
  const desktopLocationRef = useRef(null);
  const desktopDiscoverRef = useRef(null);
  const desktopProfileRef = useRef(null);
  const mobileProfileRef = useRef(null);
  const navRef = useRef(null);

  const [hoverStyle, setHoverStyle] = useState({
    left: 0,
    width: 0,
    opacity: 0,
  });



  // LOAD NOTIFICATIONS FROM THE BACKEND
  const loadNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }

    setNotificationsLoading(true);

    try {
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
      ).replace(/\/+$/, "");

      const response = await fetch(`${apiUrl}/api/notifications`, {
        credentials: "include",
      });

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok) {
        throw new Error(`Notifications request failed: ${response.status}`);
      }

      if (!contentType.includes("application/json")) {
        const responseText = await response.text();
        console.error("Notifications API returned non-JSON:", responseText);
        throw new Error("Notifications API did not return JSON.");
      }

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setNotifications(
        (Array.isArray(data.notifications) ? data.notifications : []).map(
          (notification) => ({
            ...notification,
            unread: Boolean(notification.unread),
            href: notification.href || "/notifications",
          })
        )
      );
    } catch (error) {
      console.error("Unable to load notifications:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }, [user?.id]);

  // REFRESH WHEN AUTHENTICATION CHANGES OR THE TAB REGAINS FOCUS
  useEffect(() => {
    loadNotifications();

    window.addEventListener("authChanged", loadNotifications);
    window.addEventListener("focus", loadNotifications);

    return () => {
      window.removeEventListener("authChanged", loadNotifications);
      window.removeEventListener("focus", loadNotifications);
    };
  }, [loadNotifications]);

  // MARK ONE NOTIFICATION AS READ
  const markNotificationRead = async (id) => {
    const notification = notifications.find((item) => item.id === id);

    if (!notification?.unread) return;

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, unread: false } : item
      )
    );

    try {
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
      ).replace(/\/+$/, "");

      const response = await fetch(
        `${apiUrl}/api/notifications/${encodeURIComponent(id)}/read`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to mark notification as read.");
      }
    } catch (error) {
      console.error("Unable to mark notification as read:", error);
      await loadNotifications();
    }
  };

  // MARK ALL NOTIFICATIONS AS READ
  const markAllNotificationsRead = async () => {
    if (!unreadNotificationCount) return;

    const previousNotifications = notifications;

    setNotifications((previous) =>
      previous.map((item) => ({ ...item, unread: false }))
    );

    try {
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
      ).replace(/\/+$/, "");

      const response = await fetch(`${apiUrl}/api/notifications/read-all`, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to update notifications.");
      }
    } catch (error) {
      console.error("Unable to mark all notifications as read:", error);
      setNotifications(previousNotifications);
    }
  };


  // CHECK AUTHENTICATION USING EXPRESS SESSION
  useEffect(() => {
    let cancelled = false;

    const checkAuth = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

        const response = await fetch(`${apiUrl}/api/auth/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          if (!cancelled) setUser(null);
          return;
        }

        const data = await response.json();

        if (!cancelled) {
          setUser(data.success ? data.user : null);
        }
      } catch (error) {
        console.error("Unable to check authentication:", error);

        if (!cancelled) setUser(null);
      }
    };

    checkAuth();

    // Refresh navbar when login/logout happens in the same tab.
    window.addEventListener("authChanged", checkAuth);

    // Refresh navbar when authentication changes in another tab.
    window.addEventListener("focus", checkAuth);

    return () => {
      cancelled = true;
      window.removeEventListener("authChanged", checkAuth);
      window.removeEventListener("focus", checkAuth);
    };
  }, []);



  // LOGOUT USING EXPRESS SESSION
  const handleLogout = async () => {
    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

      const response = await fetch(`${apiUrl}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to log out.");
      }

      setUser(null);
      setProfileOpen(false);
      setMobileMenuOpen(false);
      setNotificationOpen(false);
      setMessageOpen(false);

      window.dispatchEvent(new Event("authChanged"));

      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
      alert(error.message || "Unable to log out. Please try again.");
    }
  };

  // USER DETAILS
  const userName =
    user?.name ||
    `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
    "User";

  const userEmail = user?.email || "";



  const unreadMessageCount = conversations.reduce(
    (total, conversation) =>
      total + (Number(conversation.unreadCount) > 0
        ? Number(conversation.unreadCount)
        : conversation.unread
          ? 1
          : 0),
    0
  );

  const navigationLinks = [
    { name: "For Rent", href: "/properties?listingType=rent" },
    { name: "For Sale", href: "/properties?listingType=sale" },
    { name: "Short Let", href: "/properties?listingType=short-let" },
    { name: "Land & Plots", href: "/properties?type=land" },
    { name: "Commercial", href: "/properties?type=commercial" },
    { name: "New Homes", href: "/properties?type=new-homes" },
    { name: "Companies", href: "/companies" },
    { name: "Agents", href: "/agent" },
  ];

  const locationLabel = useMemo(() => {
    if (selectedLocation.city && selectedLocation.state) {
      return `${selectedLocation.city}, ${selectedLocation.state}`;
    }

    if (selectedLocation.state) return selectedLocation.state;

    return "Nigeria";
  }, [selectedLocation]);

  // CLOSE DROPDOWNS WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleClickOutside = (event) => {
      const insideLocation =
        mobileLocationRef.current?.contains(event.target) ||
        desktopLocationRef.current?.contains(event.target);

      const insideDiscover =
        desktopDiscoverRef.current?.contains(event.target);

      const insideNotification =
        mobileNotificationRef.current?.contains(event.target) ||
        desktopNotificationRef.current?.contains(event.target);

      const insideMessage =
        mobileMessageRef.current?.contains(event.target) ||
        desktopMessageRef.current?.contains(event.target);

      const insideProfile =
        desktopProfileRef.current?.contains(event.target) ||
        mobileProfileRef.current?.contains(event.target);

      if (!insideLocation) setLocationOpen(false);
      if (!insideDiscover) setDiscoverOpen(false);
      if (!insideNotification) setNotificationOpen(false);
      if (!insideMessage) setMessageOpen(false);
      if (!insideProfile) setProfileOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  // CLOSE MOBILE MENU WITH ESCAPE
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileMenuOpen]);




  useEffect(() => {
    const handleProfileUpdated = (event) => {
      const updatedUser = event.detail?.user;

      if (!updatedUser) return;

      setUser((previous) => ({
        ...(previous || {}),
        ...updatedUser,
      }));
    };

    window.addEventListener("profileUpdated", handleProfileUpdated);

    return () => {
      window.removeEventListener("profileUpdated", handleProfileUpdated);
    };
  }, []);


  const menuItemClass =
    "flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#FBF7E8] dark:hover:bg-gray-800";

  const menuTitleClass =
    "text-base font-semibold text-gray-800 dark:text-gray-100";

  const menuDescriptionClass =
    "text-xs text-gray-400 dark:text-gray-400";

  const inputClass =
    "h-11 w-full rounded-xl border border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-[#C9A227] focus:bg-white focus:ring-2 focus:ring-[#C9A227]/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:bg-gray-800";

  // REUSABLE PROFILE DROPDOWN
  // Keep this inside your Navbar component

  const userAvatar =
    user?.profileImage ||
    user?.image ||
    user?.avatar ||
    "/avatar.png";

 


const ProfileDropdown = ({ mobile = false }) => {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return document.documentElement.classList.contains("dark");
    }
    return false;
  });

  const handleEditProfile = () => {
    setProfileOpen(false);
    router.push("/account");
  };

  const handleHelpCenter = () => {
    setProfileOpen(false);
    router.push("/help-center");
  };

  const toggleDarkMode = () => {
    const nextMode = !darkMode;

    setDarkMode(nextMode);
    document.documentElement.classList.toggle("dark", nextMode);
  };

  const menuItems = [
    {
      label: "Profile",
      icon: UserRound,
      onClick: handleEditProfile,
    },
    {
      label: "Help Center",
      icon: Headset,
      onClick: handleHelpCenter,
    },
    {
      label: "Safety Tips",
      icon: ShieldCheck,
      onClick: () => {
        setProfileOpen(false);
        router.push("/help-center#safety-trust");
      },
    },
    {
      label: "Logout",
      icon: LogOut,
      onClick: handleLogout,
      danger: true,
    },
  ];

  return (
    <div
      ref={mobile ? mobileProfileRef : desktopProfileRef}
      className="relative shrink-0"
    >
      {/* Profile Button */}
      <button
        type="button"
        onClick={() => setProfileOpen((prev) => !prev)}
        aria-label="Open profile menu"
        aria-expanded={profileOpen}
        className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <img
          src={userAvatar}
          alt="Profile"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/default-avatar.png";
          }}
          className="h-10 w-10 rounded-full border-2 border-[#C9A227] object-cover"
        />

        {!mobile && (
          <ChevronDown
            size={16}
            className={`text-gray-500 transition-transform ${
              profileOpen ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {/* Profile Dropdown */}
      {profileOpen && (
        <div
          className={`absolute z-[200] w-[300px] overflow-hidden rounded-[20px] border border-gray-100 bg-white px-5 py-2 text-gray-900 shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:border-gray-700 dark:bg-gray-900 dark:text-white ${
            mobile
              ? "bottom-full right-0 mb-3"
              : "right-0 top-full mt-3"
          }`}
        >
          {/* Menu Items */}
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`flex min-h-[55px] w-full items-center gap-3 text-left transition-colors duration-200 ${
                    item.danger
                      ? "text-red-500 hover:text-red-600 dark:text-red-400"
                      : "text-gray-700 hover:text-[#C9A227] dark:text-gray-200 dark:hover:text-[#C9A227]"
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={1.8}
                    className={`shrink-0 ${
                      item.danger
                        ? "text-red-500 dark:text-red-400"
                        : "text-gray-500 dark:text-gray-300"
                    }`}
                  />

                  <span className="flex-1 text-sm font-medium">
                    {item.label}
                  </span>
                </button>
              );
            })}

            {/* Professional Dark Mode Toggle */}
            <div className="flex items-center justify-between gap-3 border-t border-gray-100 py-4 dark:border-gray-700">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {darkMode ? (
                    <Moon size={19} strokeWidth={1.8} />
                  ) : (
                    <Sun size={19} strokeWidth={1.8} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    Appearance
                  </p>

                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {darkMode
                      ? "Dark mode enabled"
                      : "Light mode enabled"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleDarkMode}
                role="switch"
                aria-checked={darkMode}
                aria-label="Toggle dark mode"
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#C9A227] focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
                  darkMode
                    ? "bg-[#C9A227]"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-300 ${
                    darkMode
                      ? "translate-x-6"
                      : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



  return (
    <>
      {/* ================= MOBILE TOP HEADER ================= */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-100 bg-white text-gray-900 shadow-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 lg:hidden">
        <div className="relative flex h-[62px] items-center justify-between px-4">
          <button
            type="button"
            aria-label={
              mobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-gray-800"
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          <Link
            href="/"
            className="absolute left-1/2 flex -translate-x-1/2 items-center justify-center"
          >
            <img
              src="/logo.png"
              alt="HomeBaze"
              className="h-14 w-auto max-w-[205px] object-contain dark:hidden"
            />
            <img
              src="/logo1.png"
              alt="HomeBaze"
              className="hidden h-9 w-auto max-w-[175px] object-contain dark:block"
            />
          </Link>

          <button
            type="button"
            aria-label={
              mobileSearchOpen
                ? "Close property search"
                : "Open property search"
            }
            aria-expanded={mobileSearchOpen}
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-gray-800"
          >
            {mobileSearchOpen ? <X size={22} /> : <Search size={22} />}
          </button>
        </div>

        {/* LOCATION ROW */}
        <div className="flex h-[38px] items-center justify-center px-4">
          <button
            type="button"
            onClick={() => setLocationDrawerOpen(true)}
            aria-label={`Choose location. Current location: ${locationLabel}`}
            className="inline-flex max-w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <MapPin size={15} className="shrink-0 text-gray-500 dark:text-gray-400" />
            <span className="max-w-[220px] truncate">
              {locationLabel}
            </span>
            <ChevronDown size={13} className="shrink-0 text-gray-500" />
          </button>
        </div>

        {/* MOBILE SEARCH */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${mobileSearchOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
            }`}
          aria-hidden={!mobileSearchOpen}
        >
          <div className="overflow-hidden">
            <form
              onSubmit={(event) => {
                event.preventDefault();

                const query = mobileSearchQuery.trim();

                if (query) {
                  router.push(`/new-listings?search=${encodeURIComponent(query)}`);
                } else {
                  router.push("/new-listings");
                }

                setMobileSearchOpen(false);
              }}
              className="border-t border-gray-100 px-4 pb-4 pt-3 dark:border-gray-800"
            >
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="search"
                  value={mobileSearchQuery}
                  onChange={(event) =>
                    setMobileSearchQuery(event.target.value)
                  }
                  placeholder="Search properties, cities, areas..."
                  aria-label="Search properties, cities, and areas"
                  tabIndex={mobileSearchOpen ? 0 : -1}
                  autoFocus={mobileSearchOpen}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:bg-white focus:ring-2 focus:ring-[#C9A227]/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-800"
                />
              </div>

              <button
                type="submit"
                tabIndex={mobileSearchOpen ? 0 : -1}
                className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#092440] text-sm font-bold text-white transition hover:bg-[#034361] dark:bg-[#C9A227] dark:text-gray-950"
              >
                <Search size={16} />
                Search Properties
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* ================= MOBILE SLIDE-IN MENU ================= */}
      <div
        className={`fixed inset-0 z-[100] lg:hidden ${mobileMenuOpen
          ? "pointer-events-auto"
          : "pointer-events-none"
          }`}
        aria-hidden={!mobileMenuOpen}
      >
        <button
          type="button"
          tabIndex={mobileMenuOpen ? 0 : -1}
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${mobileMenuOpen ? "opacity-100" : "opacity-0"
            }`}
        />

        <aside
          id="mobile-navigation-drawer"
          aria-label="Mobile navigation"
          aria-modal="true"
          role="dialog"
          className={`absolute bottom-0 right-0 top-0 flex w-[min(85vw,340px)] flex-col border-l border-gray-200 bg-white shadow-2xl transition-transform duration-300 ease-out dark:border-gray-800 dark:bg-gray-950 ${mobileMenuOpen ? "translate-x-0" : "translate-x-full"
            }`}
        >
          {/* DRAWER HEADER */}
          <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-gray-100 px-5 dark:border-gray-800">
            <div>
              <h2 className="text-lg font-extrabold text-[#01163F] dark:text-white">
                Explore HomeBaze
              </h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Find your next property
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
            >
              <X size={19} />
            </button>
          </div>

          {/* DRAWER LINKS */}
          <nav className="flex-1 overflow-y-auto px-4 py-4">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
              Browse properties
            </p>

            <div className="space-y-1">
              {navigationLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="group flex items-center justify-between rounded-xl px-3 py-3.5 text-sm font-semibold text-gray-700 transition hover:bg-amber-50 hover:text-[#01163F] dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-[#E7C85A]"
                >
                  <span>{link.name}</span>
                  <ArrowRight
                    size={16}
                    className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#B58F1E]"
                  />
                </Link>
              ))}
            </div>

            <div className="my-5 border-t border-gray-100 dark:border-gray-800" />

            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
              More from HomeBaze
            </p>

            <div className="space-y-1">
              <Link
                href="/new-listings"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-amber-50 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <Home size={18} className="text-[#B58F1E]" />
                New Listings
              </Link>

              <Link
                href="/verified-properties"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-amber-50 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <BadgeCheck size={18} className="text-[#B58F1E]" />
                Verified Properties
              </Link>

              <Link
                href="/featured-properties"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-amber-50 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <Sparkles size={18} className="text-[#B58F1E]" />
                Featured Properties
              </Link>

              <Link
                href="/companies"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-amber-50 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <Building2 size={18} className="text-[#B58F1E]" />
                Companies
              </Link>

              <Link
                href="/become-agent"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-amber-50 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <Users size={18} className="text-[#B58F1E]" />
                Become an Agent
              </Link>
            </div>
          </nav>

          {/* DRAWER FOOTER */}
          <div className="shrink-0 border-t border-gray-100 p-4 dark:border-gray-800">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                  <img
                    src={userAvatar}
                    alt="Profile"
                    onError={(event) => {
                      event.currentTarget.src = "/default-avatar.png";
                    }}
                    className="h-11 w-11 rounded-full border-2 border-[#C9A227] object-cover"
                  />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                      {userName}
                    </p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {userEmail}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-bold text-[#01163F] transition hover:bg-gray-50 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
              >
                <User size={17} />
                Login / Sign in
              </Link>
            )}

            <Link
              href="/listings/new"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#092440] py-3 text-sm font-bold text-white transition hover:bg-[#034361] dark:bg-[#C9A227] dark:text-gray-950"
            >
              <Plus size={17} />
              Post Property
            </Link>
          </div>
        </aside>
      </div>

      {/* ================= MOBILE LOCATION DRAWER ================= */}
      {locationDrawerOpen && (
        <div
          className="fixed inset-0 z-[200] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Choose your location"
        >
          <button
            type="button"
            aria-label="Close location selector"
            onClick={() => setLocationDrawerOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
          />

          <section className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-hidden border-l border-gray-200 bg-white shadow-2xl animate-in slide-in-from-right duration-300 dark:border-gray-700 dark:bg-gray-950">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-5 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold text-[#01163f] dark:text-white">
                  Choose your location
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Find properties in your preferred area
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLocationDrawerOpen(false)}
                aria-label="Close location selector"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <LocationDropdown
                selectedLocation={selectedLocation}
                setSelectedLocation={(location) => {
                  handleLocationChange(location);
                  setLocationDrawerOpen(false);
                }}
                onClose={() => setLocationDrawerOpen(false)}
                mode="drawer"
              />
            </div>
          </section>
        </div>
      )}

      {/* ================= DESKTOP TOP HEADER ================= */}
      <header className="fixed left-0 right-0 top-0 z-50 hidden bg-white text-gray-900 shadow-[0_4px_20px_rgba(0,0,0,0.12)] transition-colors dark:bg-gray-950 dark:text-gray-100 lg:block">
        <div className="flex h-[96px] items-center gap-4 px-6 xl:gap-5 xl:px-12">
          {/* LOGO */}
          <Link href="/" className="flex shrink-0 items-center">
            <img
              src="/logo.png"
              alt="HomeBaze"
              className="h-20 w-auto object-contain dark:hidden"
            />
            <img
              src="/logo1.png"
              alt="HomeBaze"
              className="hidden h-20 w-auto object-contain dark:block"
            />
          </Link>

          {/* DISCOVER */}
          <div ref={desktopDiscoverRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setDiscoverOpen((prev) => !prev)}
              aria-expanded={discoverOpen}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-base font-bold text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800 xl:text-lg"
            >
              Discover
              <ChevronDown
                size={15}
                className={`transition ${discoverOpen ? "rotate-180" : ""}`}
              />
            </button>

            {discoverOpen && (
              <div className="absolute left-0 top-full z-[100] mt-3 w-[270px] rounded-2xl border border-gray-200 bg-white p-2 text-gray-900 shadow-2xl dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                <Link href="/new-listings" className={menuItemClass}>
                  <Home size={22} className="shrink-0 text-[#034361] dark:text-[#E7C85A]" />
                  <div>
                    <p className={menuTitleClass}>New Listings</p>
                    <p className={menuDescriptionClass}>Recently added properties</p>
                  </div>
                </Link>

                <Link href="/verified-properties" className={menuItemClass}>
                  <BadgeCheck size={22} className="shrink-0 text-[#034361] dark:text-[#E7C85A]" />
                  <div>
                    <p className={menuTitleClass}>Verified Properties</p>
                    <p className={menuDescriptionClass}>Trusted property listings</p>
                  </div>
                </Link>

                <Link href="/featured-properties" className={menuItemClass}>
                  <Sparkles size={22} className="shrink-0 text-[#C9A227]" />
                  <div>
                    <p className={menuTitleClass}>Featured Properties</p>
                    <p className={menuDescriptionClass}>Hand-picked properties</p>
                  </div>
                </Link>

                <Link href="/agent" className={menuItemClass}>
                  <Users size={22} className="shrink-0 text-[#034361] dark:text-[#E7C85A]" />
                  <div>
                    <p className={menuTitleClass}>Find an Agent</p>
                    <p className={menuDescriptionClass}>Connect with property experts</p>
                  </div>
                </Link>

                <Link href="/companies" className={menuItemClass}>
                  <Building2 size={22} className="shrink-0 text-[#034361] dark:text-[#E7C85A]" />
                  <div>
                    <p className={menuTitleClass}>Companies</p>
                    <p className={menuDescriptionClass}>Explore approved companies</p>
                  </div>
                </Link>

                <Link href="/become-agent" className={menuItemClass}>
                  <User size={22} className="shrink-0 text-[#034361] dark:text-[#E7C85A]" />
                  <div>
                    <p className={menuTitleClass}>Become an Agent</p>
                    <p className={menuDescriptionClass}>Grow your property business</p>
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* DESKTOP SEARCH */}
          <div className="flex min-w-0 flex-1">
            <form
              onSubmit={(event) => {
                event.preventDefault();

                const query = desktopSearchQuery.trim();

                if (!query) {
                  router.push("/new-listings");
                  return;
                }

                router.push(
                  `/new-listings?search=${encodeURIComponent(query)}`
                );

                setDesktopSearchQuery("");
              }}
              className="relative w-full max-w-[650px]"
            >
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={desktopSearchQuery}
                onChange={(event) =>
                  setDesktopSearchQuery(event.target.value)
                }
                aria-label="Search properties"
                placeholder="Search houses, apartments, locations..."
                className={`${inputClass} pl-11 pr-24 text-sm`}
              />

              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#092440] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#034361] dark:bg-[#C9A227] dark:text-gray-950"
              >
                Search
              </button>
            </form>
          </div>

          {/* DESKTOP LOCATION */}
          <div ref={desktopLocationRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={locationOpen}
              onClick={() => setLocationOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <MapPin size={19} className="text-[#034361] dark:text-[#E7C85A]" />
              <span className="max-w-[140px] truncate text-base font-bold text-gray-800 dark:text-gray-100">
                {locationLabel}
              </span>
              <ChevronDown
                size={15}
                className={`text-gray-400 transition ${locationOpen ? "rotate-180" : ""}`}
              />
            </button>

            {locationOpen && (
              <LocationDropdown
                selectedLocation={selectedLocation}
                setSelectedLocation={handleLocationChange}
                onClose={() => setLocationOpen(false)}
              />
            )}
          </div>

          {/* DESKTOP NOTIFICATIONS */}
          <div ref={desktopNotificationRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={notificationOpen}
              onClick={() => {
                setNotificationOpen((prev) => !prev);
                setMessageOpen(false);
                setProfileOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800 xl:px-3 xl:text-base"
            >
              <span className="relative">
                <Bell size={19} />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C9A227] px-1 text-[9px] font-bold text-white">
                    {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                  </span>
                )}
              </span>
              <span>Notifications</span>
            </button>

            {notificationOpen && (
              <NotificationDropdown
                notifications={notifications}
                onRead={markNotificationRead}
                onMarkAllRead={markAllNotificationsRead}
              />
            )}
          </div>

          {/* DESKTOP MESSAGES */}
          <div ref={desktopMessageRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={messageOpen}
              onClick={() => {
                setMessageOpen((prev) => !prev);
                setNotificationOpen(false);
                setProfileOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800 xl:px-3 xl:text-base"
            >
              <span className="relative">
                <MessageCircle size={19} />
                {unreadMessageCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C9A227] px-1 text-[9px] font-bold text-white">
                    {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
                  </span>
                )}
              </span>
              <span>Messages</span>
            </button>

            {messageOpen && (
              <MessageDropdown
                messages={conversations}
                onRead={markAsRead}
                onMarkAllRead={markAllAsRead}
                onClose={() => setMessageOpen(false)}
              />
            )}
          </div>

          {/* DESKTOP LOGIN / PROFILE */}
          {user ? (
            <ProfileDropdown />
          ) : (
            <Link
              href="/login"
              className="flex shrink-0 items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-[#E7C85A] xl:px-3 xl:text-base"
            >
              <User size={19} />
              Login
            </Link>
          )}

          {/* DESKTOP POST PROPERTY */}
          <Link
            href="/listings/new"
            className="flex shrink-0 items-center gap-2 rounded-xl bg-[#092440] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#034361] dark:bg-[#C9A227] dark:text-gray-950 dark:hover:bg-[#E7C85A] xl:px-4 xl:text-base"
          >
            <Plus size={17} />
            Post Property
          </Link>
        </div>

        {/* DESKTOP CATEGORY NAVIGATION */}
        <nav className="border-t border-white/10 bg-[#092440] py-2 pl-9">
          <div
            ref={navRef}
            className="relative mx-auto flex min-h-[46px] items-center gap-7 px-6 xl:px-12"
          >
            <span
              className="absolute bottom-0 h-[5px] rounded-full bg-[#d3a634] transition-all duration-300 ease-out"
              style={{
                left: hoverStyle.left,
                width: hoverStyle.width,
                opacity: hoverStyle.opacity,
              }}
            />

            {navigationLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onMouseEnter={(event) => {
                  if (!navRef.current) return;

                  const parent = navRef.current.getBoundingClientRect();
                  const rect = event.currentTarget.getBoundingClientRect();

                  setHoverStyle({
                    left: rect.left - parent.left,
                    width: rect.width,
                    opacity: 1,
                  });
                }}
                onMouseLeave={() =>
                  setHoverStyle((prev) => ({
                    ...prev,
                    opacity: 0,
                  }))
                }
                className="relative py-3 text-sm font-medium text-gray-100 transition-colors hover:text-[#d2e0fa] xl:text-base"
              >
                {link.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      {/* ================= MOBILE BOTTOM NAVIGATION ================= */}
      <nav
        aria-label="Quick actions"
        className="fixed bottom-0 left-1/2 z-[90] flex w-full -translate-x-1/2 items-center justify-around gap-2 border border-gray-200 bg-white/95 px-3 py-3 shadow-[0_8px_35px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-gray-700 dark:bg-gray-900/95 dark:shadow-[0_8px_35px_rgba(0,0,0,0.45)] lg:hidden"
      >
        {/* NOTIFICATIONS */}
        <Link
          href="/notifications"
          aria-label="Notifications"
          title="Notifications"
          onClick={() => {
            setNotificationOpen(false);
            setMessageOpen(false);
            setProfileOpen(false);
          }}
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-[#034361] transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <Bell size={27} strokeWidth={2} />

          {unreadNotificationCount > 0 && (
            <span className="absolute right-1 top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#C9A227] px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-gray-900">
              {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
            </span>
          )}
        </Link>

        {/* MESSAGES */}
        <Link
          href="/messages"
          aria-label="Messages"
          title="Messages"
          onClick={() => {
            setMessageOpen(false);
            setNotificationOpen(false);
            setProfileOpen(false);
          }}
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-[#034361] transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <MessageCircle size={27} strokeWidth={2} />

          {unreadMessageCount > 0 && (
            <span className="absolute right-1 top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#034361] px-1 text-[10px] font-bold text-white ring-2 ring-white dark:bg-[#C9A227] dark:ring-gray-900">
              {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
            </span>
          )}
        </Link>

        {/* POST PROPERTY */}
        <Link
          href="/listings/new"
          aria-label="Post Property"
          title="Post Property"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#092440] text-white transition hover:bg-[#034361] dark:bg-[#C9A227] dark:text-gray-950 dark:hover:bg-[#E7C85A]"
        >
          <Plus size={30} strokeWidth={2.2} />
        </Link>

        {/* BECOME AN AGENT */}
        <Link
          href="/become-agent"
          aria-label="Become an Agent"
          title="Become an Agent"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[#034361] transition hover:bg-[#FBF7E8] dark:text-[#E7C85A] dark:hover:bg-gray-800"
        >
          <Users size={25} strokeWidth={2} />
        </Link>

        {/* MOBILE LOGIN / PROFILE */}
        {user ? (
          <ProfileDropdown mobile />
        ) : (
          <Link
            href="/login"
            aria-label="Login"
            title="Login"
            className="flex h-14 w-14 items-center justify-center text-[#034361] transition dark:text-gray-100 dark:hover:bg-gray-800"
          >
            <User size={27} strokeWidth={2} />
          </Link>
        )}
      </nav>
    </>
  );
}
