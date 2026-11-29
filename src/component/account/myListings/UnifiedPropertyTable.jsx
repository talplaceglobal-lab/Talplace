"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  FilePenLine,
  ExternalLink,
  X,
  Loader2,
  RefreshCw,
  KeyRound,
  MoreVertical,
  Copy,
} from "lucide-react";

function formatPrice(price, currency = "NGN", pricePeriod) {
  if (price === null || price === undefined || price === "") {
    return "Price on request";
  }

  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice)) {
    return `${currency} ${price}`;
  }

  try {
    const formatted = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 0,
    }).format(numericPrice);

    return pricePeriod ? `${formatted} / ${String(pricePeriod).toLowerCase()}` : formatted;
  } catch {
    return `${currency || "NGN"} ${numericPrice.toLocaleString()}`;
  }
}

function formatStatus(listing) {
  const status = listing.displayStatus || listing.status || "DRAFT";

  const labels = {
    PUBLISHED: "Published",
    APPROVED: "Published",
    DRAFT: "Draft",
    PENDING_REVIEW: "Pending review",
    REJECTED: "Rejected",
    ARCHIVED: "Archived",
  };

  return labels[status] || status.replace(/_/g, " ").toLowerCase();
}

function statusClasses(listing) {
  const status = listing.displayStatus || listing.status;

  if (status === "PUBLISHED" || status === "APPROVED") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  if (status === "PENDING_REVIEW") {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
  }

  if (status === "REJECTED") {
    return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300";
  }

  if (status === "ARCHIVED") {
    return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  }

  return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300";
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
const TOUR_VIEWER_URL =
  (process.env.NEXT_PUBLIC_TOUR_VIEWER_URL || "http://localhost:5001").replace(/\/+$/, "");

const availabilityOptions = [
  { value: "AVAILABLE", label: "Available" },
  { value: "RENTED", label: "Rented" },
  { value: "SOLD", label: "Sold" },
  { value: "UNAVAILABLE", label: "Unavailable" },
];

function PanoramaClickPreview({ imageUrl, imageFile, onPlace, disabled = false }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [previewStatus, setPreviewStatus] = useState("Loading panorama preview...");

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";

    async function loadPannellum() {
      if (window.pannellum) return;

      const scriptUrl = `${TOUR_VIEWER_URL}/assets/pannellum/pannellum.js`;

      await new Promise((resolve, reject) => {
        let script = document.querySelector(
          'script[data-talplace-pannellum="true"]'
        );

        if (script?.dataset.loaded === "true" && window.pannellum) {
          resolve();
          return;
        }

        if (!script) {
          script = document.createElement("script");
          script.src = scriptUrl;
          script.async = true;
          script.dataset.talplacePannellum = "true";
          document.head.appendChild(script);
        }

        script.addEventListener("load", () => {
          script.dataset.loaded = "true";
          resolve();
        }, { once: true });

        script.addEventListener("error", reject, { once: true });
      });
    }

    async function initializePreview() {
      try {
        setPreviewStatus("Loading panorama preview...");

        if (!document.querySelector('link[data-talplace-pannellum-css="true"]')) {
          const stylesheet = document.createElement("link");
          stylesheet.rel = "stylesheet";
          stylesheet.href = `${TOUR_VIEWER_URL}/assets/pannellum/pannellum.css`;
          stylesheet.dataset.talplacePannellumCss = "true";
          document.head.appendChild(stylesheet);
        }

        await loadPannellum();

        if (cancelled) return;

        let imageBlob = imageFile;

        if (!imageBlob) {
          const response = await fetch(imageUrl, {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: { Accept: "image/*" },
          });

          if (!response.ok) {
            throw new Error("Unable to retrieve this panorama. Please refresh and try again.");
          }

          imageBlob = await response.blob();
        }

        if (!imageBlob.type.startsWith("image/")) {
          throw new Error("The panorama preview did not return a valid image.");
        }

        objectUrl = URL.createObjectURL(imageBlob);

        if (cancelled || !containerRef.current) return;

        viewerRef.current = window.pannellum.viewer(containerRef.current, {
          type: "equirectangular",
          panorama: objectUrl,
          autoLoad: true,
          showControls: true,
          mouseZoom: true,
          compass: false,
          hfov: 100,
          minHfov: 50,
          maxHfov: 120,
        });

        viewerRef.current.on("load", () => {
          if (!cancelled) setPreviewStatus("");
        });
      } catch (error) {
        if (!cancelled) {
          setPreviewStatus(error.message || "Unable to load panorama preview.");
        }
      }
    }

    if (imageUrl || imageFile) void initializePreview();

    return () => {
      cancelled = true;

      if (viewerRef.current) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }

      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl, imageFile]);

  function handlePanoramaClick(event) {
    if (disabled || !viewerRef.current || !onPlace) return;

    try {
      const coordinates = viewerRef.current.mouseEventToCoords(
        event.nativeEvent
      );

      if (
        !Array.isArray(coordinates) ||
        !Number.isFinite(coordinates[0]) ||
        !Number.isFinite(coordinates[1])
      ) {
        return;
      }

      onPlace({
        pitch: Number(coordinates[0].toFixed(2)),
        yaw: Number(coordinates[1].toFixed(2)),
      });
    } catch (error) {
      console.error("Panorama click positioning failed:", error);
      setPreviewStatus("Unable to read that panorama position. Try again.");
    }
  }

  return (
    <div>
      {previewStatus && (
        <p className="mb-2 rounded-lg bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {previewStatus}
        </p>
      )}

      <div
        ref={containerRef}
        onClick={handlePanoramaClick}
        className="relative h-[320px] w-full overflow-hidden rounded-xl bg-slate-950"
        style={{ height: "320px", minHeight: "320px", cursor: disabled || !onPlace ? "default" : "crosshair" }}
        aria-label={onPlace ? "360-degree panorama. Click to position a navigation arrow." : "360-degree room panorama preview."}
      />

      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        {onPlace ? "Drag to look around. Click the panorama to position the selected navigation arrow." : "Drag to look around and inspect the full 360-degree room panorama."}
      </p>
    </div>
  );
}

export default function UnifiedPropertyTable({
  listings = [],
  loading = false,
  onRefresh,
}) {
  const [savingAvailability, setSavingAvailability] = useState({});
  const [availabilityErrors, setAvailabilityErrors] = useState({});

  const [tourProperty, setTourProperty] = useState(null);
  const [panoramaFiles, setPanoramaFiles] = useState([]);
  const [panoramaTitles, setPanoramaTitles] = useState([]);
  const [startPanoramaScene, setStartPanoramaScene] = useState(0);
  const [uploadingTour, setUploadingTour] = useState(false);
  const [tourError, setTourError] = useState("");
  const [tourSuccess, setTourSuccess] = useState("");
  const [savedTourScenes, setSavedTourScenes] = useState([]);
  const [loadingTourScenes, setLoadingTourScenes] = useState(false);
  const [savingTourNavigation, setSavingTourNavigation] = useState(false);
  const [navigationDrafts, setNavigationDrafts] = useState({});
  const [navigationTargetDrafts, setNavigationTargetDrafts] = useState({});
  const [navigationLabelDrafts, setNavigationLabelDrafts] = useState({});
  const [tourStartSceneId, setTourStartSceneId] = useState("");
  const [tourSceneOrder, setTourSceneOrder] = useState([]);
  const [navigationChainSceneIds, setNavigationChainSceneIds] = useState([]);

  const [tourPins, setTourPins] = useState([]);
  const [loadingTourPins, setLoadingTourPins] = useState(false);
  const [generatingTourPin, setGeneratingTourPin] = useState(false);
  const [revokingTourPinId, setRevokingTourPinId] = useState("");
  const [generatedTourPin, setGeneratedTourPin] = useState(null);
  const [tourPinError, setTourPinError] = useState("");
  const [tourPinSuccess, setTourPinSuccess] = useState("");
  const [openActionId, setOpenActionId] = useState(null);


  async function loadTourPinsForProperty(propertyId) {
    if (!propertyId) return;

    setLoadingTourPins(true);
    setTourPinError("");

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/pins`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to load PIN history.");
      }

      setTourPins(Array.isArray(data.pins) ? data.pins : []);
    } catch (error) {
      setTourPinError(error.message || "Unable to load PIN history.");
    } finally {
      setLoadingTourPins(false);
    }
  }

  async function generateVirtualTourPin() {
    const propertyId = tourProperty?.propertyId || tourProperty?.id;

    if (!propertyId || tourProperty?.isOwner !== true) return;

    setGeneratingTourPin(true);
    setTourPinError("");
    setTourPinSuccess("");
    setGeneratedTourPin(null);

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/pins`,
        {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true || !data.pin?.code) {
        throw new Error(data.message || "Unable to generate a tour PIN.");
      }

      setGeneratedTourPin({
        code: String(data.pin.code),
        expiresInHours: Number(data.pin.expiresInHours) || 48,
      });

      setTourPinSuccess("PIN generated. Copy it and send it privately to your buyer.");

      await loadTourPinsForProperty(propertyId);
    } catch (error) {
      setTourPinError(error.message || "Unable to generate a tour PIN.");
    } finally {
      setGeneratingTourPin(false);
    }
  }

  async function copyGeneratedTourPin() {
    if (!generatedTourPin?.code) return;

    try {
      await navigator.clipboard.writeText(generatedTourPin.code);
      setTourPinSuccess("PIN copied. You can now send it privately to your buyer.");
    } catch {
      setTourPinError("Unable to copy automatically. Please select and copy the PIN.");
    }
  }

  async function revokeVirtualTourPin(pinId) {
    const propertyId = tourProperty?.propertyId || tourProperty?.id;

    if (!propertyId || !pinId || tourProperty?.isOwner !== true) return;

    setRevokingTourPinId(pinId);
    setTourPinError("");
    setTourPinSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/pins/${encodeURIComponent(pinId)}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to revoke this PIN.");
      }

      setTourPinSuccess("Unused PIN revoked successfully.");
      await loadTourPinsForProperty(propertyId);
    } catch (error) {
      setTourPinError(error.message || "Unable to revoke this PIN.");
    } finally {
      setRevokingTourPinId("");
    }
  }

  async function loadTourScenesForProperty(propertyId) {
    if (!propertyId) return;

    setLoadingTourScenes(true);
    setTourError("");

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/scenes`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        if (response.status === 404 || response.status === 400) {
          setSavedTourScenes([]);
          setNavigationDrafts({});
          setTourStartSceneId("");
          return;
        }

        throw new Error(data.message || "Unable to load saved tour rooms.");
      }

      const scenes = Array.isArray(data.tour?.scenes)
        ? data.tour.scenes
        : [];

      const validSceneIds = new Set(scenes.map((scene) => scene.id));
      const savedOrder = Array.isArray(data.tour?.sceneOrder)
        ? data.tour.sceneOrder.filter(
            (id, index, order) =>
              validSceneIds.has(id) && order.indexOf(id) === index
          )
        : [];
      const completeOrder = [
        ...savedOrder,
        ...scenes
          .map((scene) => scene.id)
          .filter((id) => !savedOrder.includes(id)),
      ];

      setTourSceneOrder(completeOrder);
      setSavedTourScenes(scenes);
      const initialStartSceneId = data.tour?.startSceneId || scenes[0]?.id || "";
      setTourStartSceneId(initialStartSceneId);
      setNavigationChainSceneIds(initialStartSceneId ? [initialStartSceneId] : []);
      setNavigationTargetDrafts((current) => {
        const next = {};
        scenes.forEach((scene) => {
          const existing = current[scene.id];
          next[scene.id] = scenes.some(
            (target) => target.id === existing && target.id !== scene.id
          )
            ? existing
            : scenes.find((target) => target.id !== scene.id)?.id || "";
        });
        return next;
      });

      setNavigationLabelDrafts((current) => {
        const next = {};
        scenes.forEach((scene) => {
          next[scene.id] = current[scene.id] || "";
        });
        return next;
      });

      const drafts = {};

      scenes.forEach((scene) => {
        drafts[scene.id] = Array.isArray(scene.hotspots)
          ? scene.hotspots.map((hotspot) => ({
              targetSceneId: hotspot.targetSceneId || "",
              text: hotspot.text || "Go to room",
              yaw: Number(hotspot.yaw) || 0,
              pitch: Number(hotspot.pitch) || 0,
            }))
          : [];
      });

      setNavigationDrafts(drafts);
    } catch (error) {
      setTourError(error.message || "Unable to load saved tour rooms.");
    } finally {
      setLoadingTourScenes(false);
    }
  }

  function moveTourScene(sceneId, direction) {
    setTourSceneOrder((current) => {
      const next = [...current];
      const currentIndex = next.indexOf(sceneId);
      const targetIndex = currentIndex + direction;

      if (
        currentIndex < 0 ||
        targetIndex < 0 ||
        targetIndex >= next.length
      ) {
        return current;
      }

      [next[currentIndex], next[targetIndex]] = [
        next[targetIndex],
        next[currentIndex],
      ];

      return next;
    });
  }

  function updateNavigationHotspot(sceneId, hotspotIndex, field, value) {
    setNavigationDrafts((current) => {
      const next = { ...current };
      const hotspots = [...(next[sceneId] || [])];

      hotspots[hotspotIndex] = {
        ...hotspots[hotspotIndex],
        [field]: value,
      };

      next[sceneId] = hotspots;
      return next;
    });
  }


  function removeNavigationHotspot(sceneId, hotspotIndex) {
    setNavigationDrafts((current) => ({
      ...current,
      [sceneId]: (current[sceneId] || []).filter(
        (_, index) => index !== hotspotIndex
      ),
    }));
  }

  function addVisualNavigationHotspotForScene(sceneId, targetSceneId, label, coordinates) {
    const source = savedTourScenes.find((scene) => scene.id === sceneId);
    const target = savedTourScenes.find(
      (scene) => scene.id === targetSceneId && scene.id !== sceneId
    );
    const currentChain = navigationChainSceneIds.length
      ? navigationChainSceneIds
      : [tourStartSceneId || sceneId];

    if (!sceneId || !target || currentChain[currentChain.length - 1] !== sceneId) {
      setTourError("Choose the next destination from the current walkthrough room.");
      return;
    }

    if (currentChain.includes(target.id)) {
      setTourError("That room is already in the walkthrough sequence. Choose a room not visited yet.");
      return;
    }

    const currentHotspots = navigationDrafts[sceneId] || [];

    if (currentHotspots.length >= 20) {
      setTourError("This room already has the maximum of 20 navigation arrows.");
      return;
    }

    const nextLabel = label.trim() || `Go to ${target.title || "room"}`;
    const nextChain = [...currentChain, target.id];
    const nextDestination = savedTourScenes.find(
      (scene) => !nextChain.includes(scene.id)
    );

    setNavigationDrafts((current) => ({
      ...current,
      [sceneId]: [
        ...(current[sceneId] || []),
        {
          targetSceneId: target.id,
          text: nextLabel.slice(0, 80),
          yaw: coordinates.yaw,
          pitch: coordinates.pitch,
        },
      ],
    }));

    setNavigationChainSceneIds(nextChain);
    setTourSceneOrder((current) => [
      ...nextChain,
      ...current.filter((id) => !nextChain.includes(id)),
    ]);

    setNavigationTargetDrafts((current) => ({
      ...current,
      [target.id]: nextDestination?.id || "",
    }));
    setNavigationLabelDrafts((current) => ({
      ...current,
      [target.id]: "",
    }));

    setTourError("");
    setTourSuccess(
      nextDestination
        ? `${source?.title || "Room"} → ${target.title}. ${target.title} is now the next source room.`
        : `${source?.title || "Room"} → ${target.title}. The walkthrough sequence is complete.`
    );
  }
  async function saveTourNavigation() {
    const propertyId = tourProperty?.propertyId || tourProperty?.id;

    if (!propertyId || !savedTourScenes.length) {
      setTourError("No saved panorama rooms are available to configure.");
      return;
    }

    const sceneIds = savedTourScenes.map((scene) => scene.id);
    const normalizedOrder = tourSceneOrder.filter((id) =>
      sceneIds.includes(id)
    );

    if (
      normalizedOrder.length !== sceneIds.length ||
      new Set(normalizedOrder).size !== sceneIds.length
    ) {
      setTourError("Every room must appear exactly once in the walkthrough order.");
      return;
    }

    if (!sceneIds.includes(tourStartSceneId)) {
      setTourError("Choose a valid starting room for the walkthrough.");
      return;
    }

    const scenes = savedTourScenes.map((scene) => ({
      sceneId: scene.id,
      hotspots: (navigationDrafts[scene.id] || []).map((hotspot) => ({
        targetSceneId: hotspot.targetSceneId,
        text: hotspot.text.trim(),
        yaw: Number(hotspot.yaw),
        pitch: Number(hotspot.pitch),
      })),
    }));

    for (const scene of scenes) {
      if (scene.hotspots.length > 20) {
        setTourError("Each room can have a maximum of 20 navigation arrows.");
        return;
      }

      for (const hotspot of scene.hotspots) {
        if (
          !hotspot.targetSceneId ||
          hotspot.targetSceneId === scene.sceneId ||
          !savedTourScenes.some((item) => item.id === hotspot.targetSceneId)
        ) {
          setTourError("Choose a valid destination room for every arrow.");
          return;
        }

        if (!hotspot.text || hotspot.text.length > 80) {
          setTourError("Every arrow needs a label of 1 to 80 characters.");
          return;
        }

        if (
          !Number.isFinite(hotspot.yaw) ||
          hotspot.yaw < -180 ||
          hotspot.yaw > 180 ||
          !Number.isFinite(hotspot.pitch) ||
          hotspot.pitch < -90 ||
          hotspot.pitch > 90
        ) {
          setTourError("Arrow positions must use valid yaw and pitch values.");
          return;
        }
      }
    }

    setSavingTourNavigation(true);
    setTourError("");
    setTourSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/navigation`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ scenes, sceneOrder: normalizedOrder, startSceneId: tourStartSceneId }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to save room navigation.");
      }

      setTourSuccess(
        `${data.navigationCount || 0} navigation arrow(s) saved successfully.`
      );

      await loadTourScenesForProperty(propertyId);
    } catch (error) {
      setTourError(error.message || "Unable to save room navigation.");
    } finally {
      setSavingTourNavigation(false);
    }
  }
  async function uploadNativePanoramas() {
    const propertyId = tourProperty?.propertyId || tourProperty?.id;

    if (!propertyId) {
      setTourError("The property could not be identified.");
      return;
    }

    if (panoramaFiles.length !== 1) {
      setTourError("Select exactly one room panorama image.");
      return;
    }

    if (panoramaTitles.length !== panoramaFiles.length) {
      setTourError("Please provide a name for every room.");
      return;
    }

    if (
      panoramaTitles.some(
        (title) => !title.trim() || title.trim().length > 80
      )
    ) {
      setTourError("Room names must be between 1 and 80 characters.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    const totalSize = panoramaFiles.reduce(
      (total, file) => total + file.size,
      0
    );

    if (
      panoramaFiles.some((file) => {
        const extension = file.name
          .slice(file.name.lastIndexOf("."))
          .toLowerCase();

        return (
          !allowedExtensions.includes(extension) ||
          (file.type && !allowedTypes.includes(file.type))
        );
      })
    ) {
      setTourError("Use JPEG, PNG, or WebP panorama images only.");
      return;
    }

    if (panoramaFiles.some((file) => file.size > 25 * 1024 * 1024)) {
      setTourError("Each panorama image must not exceed 25MB.");
      return;
    }

    if (totalSize > 100 * 1024 * 1024) {
      setTourError("The combined panorama upload cannot exceed 100MB.");
      return;
    }

    if (
      !Number.isInteger(startPanoramaScene) ||
      startPanoramaScene < 0 ||
      startPanoramaScene >= panoramaFiles.length
    ) {
      setTourError("Choose a valid starting room.");
      return;
    }

    setUploadingTour(true);
    setTourError("");
    setTourSuccess("");

    try {
      const formData = new FormData();

      panoramaFiles.forEach((file) => {
        formData.append("panoramas", file);
      });

      formData.append(
        "sceneTitles",
        JSON.stringify(panoramaTitles.map((title) => title.trim()))
      );

      formData.append("startSceneIndex", String(startPanoramaScene));

      formData.append("uploadMode", "append");

      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/panoramas`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        throw new Error(
          data.message || "Unable to upload the 360 panorama tour."
        );
      }

      setTourSuccess("Room saved successfully. You can now add another room.");
      setPanoramaFiles([]);
      setPanoramaTitles([]);
      const panoramaInput = document.getElementById("native-panorama-files");
      if (panoramaInput) panoramaInput.value = "";
      setStartPanoramaScene(0);

      await loadTourScenesForProperty(propertyId);

      if (onRefresh) {
        await onRefresh();
      }
    } catch (error) {
      setTourError(
        error.message || "Unable to upload the 360 panorama tour."
      );
    } finally {
      setUploadingTour(false);
    }
  }




  async function updateAvailability(propertyId, availabilityStatus) {
    setSavingAvailability((current) => ({ ...current, [propertyId]: true }));
    setAvailabilityErrors((current) => ({ ...current, [propertyId]: "" }));

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/availability`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ availabilityStatus }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update availability.");
      }

      if (onRefresh) await onRefresh();
    } catch (error) {
      setAvailabilityErrors((current) => ({
        ...current,
        [propertyId]: error.message || "Unable to update availability.",
      }));
    } finally {
      setSavingAvailability((current) => ({
        ...current,
        [propertyId]: false,
      }));
    }
  }
  if (loading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131e30]">
        <div className="space-y-4 p-5">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex animate-pulse items-center gap-4"
            >
              <div className="h-14 w-16 rounded-lg bg-slate-200 dark:bg-slate-700" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="hidden h-7 w-20 rounded-full bg-slate-200 dark:bg-slate-700 sm:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!listings.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-[#131e30]">
        <Building2
          size={38}
          className="mx-auto text-slate-300 dark:text-slate-600"
        />
        <h3 className="mt-3 font-bold text-[#01163f] dark:text-white">
          No listings found
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Your original properties and authorized agent reposts will appear together here.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/properties/create"
            className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
          >
            Add property
          </Link>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131e30]">
      <div className="overflow-x-auto">

       
        <table className="w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400">
              <th className="px-5 py-4 font-bold">Listing</th>
              <th className="px-4 py-4 font-bold">Source</th>
              <th className="px-4 py-4 font-bold">Status</th>
              <th className="px-4 py-4 font-bold">Availability</th>
              <th className="px-4 py-4 font-bold">Price</th>
              <th className="px-4 py-4 font-bold">Last updated</th>
              <th className="px-5 py-4 text-right font-bold">Actions</th>

            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {listings.map((listing) => {
              const isRepost = listing.sourceType === "AGENT_REPOST";
              const actionKey = `${listing.sourceType || "OWNER_PROPERTY"}:${listing.id}`;

             
              const editPath = isRepost
                ? `/agent/reposts/${listing.id}/edit`
                : `/listings/edit/${listing.id}`;


              const firstImage = Array.isArray(listing.images)
                ? listing.images.find((media) => media?.url)
                : null;

              const location = [
                listing.address,
                listing.city,
                listing.state,
              ].filter(Boolean).join(", ");

              return (
                <tr
                  key={`${listing.sourceType || "OWNER_PROPERTY"}:${listing.id}`}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-4">
                    <div className="flex min-w-[250px] items-center gap-3">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                        {firstImage ? (
                          <img
                            src={firstImage.url}
                            alt={firstImage.altText || listing.title || "Property"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Building2
                              size={23}
                              className="text-slate-400"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="max-w-[260px] truncate text-sm font-bold text-[#01163f] dark:text-white">
                          {listing.title || "Untitled listing"}
                        </p>
                        <p className="mt-1 max-w-[260px] truncate text-xs text-slate-500 dark:text-slate-400">
                          {location || "Location not provided"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${isRepost
                      ? "bg-[#c9a227]/15 text-[#9a7410] dark:text-[#e4c45e]"
                      : "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                      }`}>
                      {isRepost ? "Agent repost" : "Original listing"}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusClasses(listing)}`}>
                      {formatStatus(listing)}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    {!isRepost && listing.isOwner ? (
                      <div className="min-w-[145px]">
                        <select
                          value={listing.availabilityStatus || "AVAILABLE"}
                          disabled={Boolean(savingAvailability[listing.id])}
                          onChange={(event) =>
                            updateAvailability(listing.id, event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#c9a227] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          aria-label={`Availability for ${listing.title || "property"}`}
                        >
                          {availabilityOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {availabilityErrors[listing.id] && (
                          <p className="mt-1 max-w-[180px] text-xs text-red-600">
                            {availabilityErrors[listing.id]}
                          </p>
                        )}
                        {savingAvailability[listing.id] && (
                          <p className="mt-1 text-xs text-slate-500">Saving...</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {listing.availabilityStatus
                          ? listing.availabilityStatus.replace(/_/g, " ").toLowerCase()
                          : "Not set"}
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-[#01163f] dark:text-white">
                    {formatPrice(listing.price, listing.currency, listing.pricePeriod)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500 dark:text-slate-400">
                    {formatDate(listing.updatedAt || listing.createdAt)}
                  </td>



                  <td className="px-5 py-4">
                    <div className="flex justify-end">
                      {/* Three-dot menu */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenActionId((current) =>
                              current === actionKey ? null : actionKey
                            )
                          }
                          aria-label={`Actions for ${listing.title || "property"}`}
                          aria-expanded={openActionId === actionKey}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${openActionId === actionKey
                              ? "border-[#c9a227] bg-[#c9a227]/10 text-[#9a7410]"
                              : "border-slate-200 text-slate-500 hover:border-[#c9a227] hover:bg-slate-50 hover:text-[#01163f]"
                            } dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800`}
                        >
                          <MoreVertical size={19} />
                        </button>

                        {/* Dropdown menu */}
                        {openActionId === actionKey && (
                          <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-[#1b2940]">

                            {/* View listing */}
                            {!isRepost && (
                              <Link
                                href={`/properties/${listing.id}`}
                                onClick={() => setOpenActionId(null)}
                                className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                <ExternalLink size={16} className="text-[#c9a227]" />
                                View Listing
                              </Link>
                            )}

                            {/* Configure */}
                            {!isRepost && listing.isOwner === true && (
                              <button
                                type="button"
                                onClick={() => {
                                  const propertyId = listing.propertyId || listing.id;
                                  setOpenActionId(null);
                                  setTourProperty(listing);
                                  setPanoramaFiles([]);
                                  setPanoramaTitles([]);
                                  setStartPanoramaScene(0);
                                                                                          setTourError("");
                                  setTourSuccess("");
                                  setTourPinError("");
                                  setTourPinSuccess("");
                                  setGeneratedTourPin(null);
                                  void loadTourScenesForProperty(propertyId);
                                  void loadTourPinsForProperty(propertyId);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                <KeyRound size={16} className="text-[#c9a227]" />
                                Configure
                              </button>
                            )}

                            {/* Edit listing */}
                            <Link
                              href={editPath}
                              onClick={() => setOpenActionId(null)}
                              className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <FilePenLine size={16} className="text-[#c9a227]" />
                              Edit Listing
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Original listings and agent reposts are shown together. Editing a repost does not edit the owner&apos;s original listing.
      </div>

      {tourProperty && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#131e30]">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#01163f] dark:text-white">
                  Upload virtual tour
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {tourProperty.title || "Property"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (uploadingTour) return;
                  setTourProperty(null);
                  setPanoramaFiles([]);
                  setPanoramaTitles([]);
                  setStartPanoramaScene(0);
                  setTourError("");
                  setTourSuccess("");
                }}
                disabled={uploadingTour}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {tourProperty.isOwner === true && (
              <section className="mb-6 rounded-xl border border-[#c9a227]/40 bg-amber-50/50 p-4 dark:bg-slate-900/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#01163f] dark:text-white">
                      Buyer virtual-tour access
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Generate a six-digit PIN and send it privately to your buyer.
                      Each PIN expires after 48 hours and can only be used once.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={generateVirtualTourPin}
                    disabled={generatingTourPin}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#01163f] px-3 py-2 text-xs font-semibold text-white hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#c9a227] dark:text-[#01163f]"
                  >
                    {generatingTourPin && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    {generatingTourPin ? "Generating..." : "Generate PIN"}
                  </button>
                </div>

                {generatedTourPin && (
                  <div className="mt-4 rounded-lg border border-emerald-300 bg-white p-4 dark:border-emerald-800 dark:bg-slate-950">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      Your new virtual-tour PIN
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="font-mono text-3xl font-bold tracking-[0.25em] text-[#01163f] dark:text-white">
                        {generatedTourPin.code}
                      </span>

                      <button
                        type="button"
                        onClick={copyGeneratedTourPin}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Copy size={14} />
                        Copy PIN
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Expires in {generatedTourPin.expiresInHours} hours.
                      Save or send it now; it cannot be retrieved from history later.
                    </p>
                  </div>
                )}

                {tourPinError && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
                    {tourPinError}
                  </p>
                )}

                {tourPinSuccess && (
                  <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    {tourPinSuccess}
                  </p>
                )}


              </section>
            )}

            <section className="mb-5 rounded-xl border border-[#c9a227]/40 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c9a227]/15">
                  <KeyRound size={20} className="text-[#c9a227]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#01163f] dark:text-white">
                    Build your property&apos;s 360-degree tour
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Upload panorama images, name each capture point, and choose where visitors start. Use images with a 2:1 aspect ratio.
                  </p>
                </div>
              </div>

              {loadingTourScenes && (
                <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
                  Checking the existing tour before allowing uploads...
                </p>
              )}
                <input
                id="native-panorama-files"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                disabled={uploadingTour || loadingTourScenes}
                className="hidden"
                onChange={(event) => {
                  const selectedFile = event.target.files?.[0];

                  setTourError("");
                  setTourSuccess("");
                  setPanoramaFiles([]);
                  setPanoramaTitles([]);
                  setStartPanoramaScene(0);

                  if (!selectedFile) return;

                  const validExtensions = [".jpg", ".jpeg", ".png", ".webp"];
                  const validMimeTypes = ["image/jpeg", "image/png", "image/webp"];
                  const extension = selectedFile.name
                    .slice(selectedFile.name.lastIndexOf("."))
                    .toLowerCase();

                  if (
                    !validExtensions.includes(extension) ||
                    (selectedFile.type && !validMimeTypes.includes(selectedFile.type))
                  ) {
                    setTourError("Use JPEG, PNG or WebP panorama images only.");
                    event.target.value = "";
                    return;
                  }

                  if (selectedFile.size > 25 * 1024 * 1024) {
                    setTourError("The panorama image must not exceed 25MB.");
                    event.target.value = "";
                    return;
                  }

                  const roomName = selectedFile.name
                    .replace(/\.[^.]+$/, "")
                    .replace(/[-_]+/g, " ")
                    .trim();

                  setPanoramaFiles([selectedFile]);
                  setPanoramaTitles([roomName || "New room"]);
                }}
              />

              <label
                htmlFor="native-panorama-files"
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#01163f] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
              >
                <FilePenLine size={15} />
                {panoramaFiles.length > 0 ? "Change panorama image" : "Choose a room panorama"}
              </label>

              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Add one room at a time | JPEG, PNG or WebP | 25 MB maximum | Use a 2:1 panorama image
              </p>

              {panoramaFiles.length > 0 && (
                <div className="mt-4 space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div>
                    <h4 className="text-sm font-bold text-[#01163f] dark:text-white">
                      Preview and save this room
                    </h4>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Look around the full 360-degree image before saving it to the property tour.
                    </p>
                  </div>

                  <label
                    htmlFor="panorama-title-0"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Room name
                  </label>

                  <input
                    id="panorama-title-0"
                    type="text"
                    maxLength={80}
                    value={panoramaTitles[0] || ""}
                    onChange={(event) => setPanoramaTitles([event.target.value])}
                    disabled={uploadingTour}
                    placeholder="e.g. Living Room"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />

                  <p className="truncate text-[10px] text-slate-400">
                    {panoramaFiles[0].name} | {(panoramaFiles[0].size / (1024 * 1024)).toFixed(2)} MB
                  </p>

                  <PanoramaClickPreview
                    key={`${panoramaFiles[0].name}-${panoramaFiles[0].lastModified}`}
                    imageFile={panoramaFiles[0]}
                  />

                  <p className="rounded-lg bg-blue-50 p-3 text-[11px] leading-5 text-blue-800 dark:bg-blue-950/30 dark:text-blue-200">This room will be added to the existing tour. Existing rooms, navigation and the visitor starting room will remain unchanged.</p>

                  <button
                    type="button"
                    onClick={uploadNativePanoramas}
                    disabled={
                      uploadingTour ||
                      loadingTourScenes ||
                      !panoramaTitles[0]?.trim()
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#c9a227] px-4 py-3 text-sm font-bold text-[#01163f] transition hover:bg-[#d9b43b] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {uploadingTour && (
                      <Loader2 size={16} className="animate-spin" />
                    )}
                    {uploadingTour ? "Saving room..." : "Save room"}
                  </button>
                </div>
              )}
          </section>

            {(loadingTourScenes || savedTourScenes.length > 0) && (
              <section className="mb-6 rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-slate-700 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#01163f] dark:text-white">
                      Connect your capture points
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Add clickable arrows so visitors can move between capture points.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => loadTourScenesForProperty(
                      tourProperty.propertyId || tourProperty.id
                    )}
                    disabled={loadingTourScenes || savingTourNavigation}
                    className="text-xs font-semibold text-[#9a7410] hover:underline disabled:opacity-50 dark:text-[#e4c45e]"
                  >
                    {loadingTourScenes ? "Refreshing..." : "Refresh capture points"}
                  </button>
                </div>

                {loadingTourScenes ? (
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    Loading saved capture points...
                  </p>
                ) : (
                  <>
                    <div className="mt-4 space-y-4">
                      {tourSceneOrder
                        .map((sceneId) => savedTourScenes.find((scene) => scene.id === sceneId))
                        .filter(Boolean)
                        .map((scene, index) => {
                          const hotspots = navigationDrafts[scene.id] || [];
                          const destinationSceneId = navigationTargetDrafts[scene.id] || "";
                          const propertyId = tourProperty?.propertyId || tourProperty?.id;
                          const isStartingRoom = scene.id === tourStartSceneId;
                          const isActiveSource =
                            scene.id === navigationChainSceneIds[navigationChainSceneIds.length - 1];

                          return (
                            <div
                              key={scene.id}
                              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h4 className="text-sm font-bold text-[#01163f] dark:text-white">
                                    {scene.title || "Untitled room"}
                                  </h4>
                                  <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                    Walkthrough step {index + 1} · {hotspots.length} navigation arrow(s)
                                  </p>
                                  {isStartingRoom && (
                                    <span className="mt-2 inline-flex rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                      Visitor starting room
                                    </span>
                                  )}
                                  <p className="mt-2 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                    {isActiveSource
                                      ? navigationChainSceneIds.length >= savedTourScenes.length
                                        ? "Walkthrough complete"
                                        : "Active source — add the next connection here"
                                      : navigationChainSceneIds.includes(scene.id)
                                        ? "Already in walkthrough sequence"
                                        : "Waiting for the previous connection"}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {!isStartingRoom && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setTourStartSceneId(scene.id);
                                        setNavigationChainSceneIds([scene.id]);
                                        setTourSceneOrder((current) => [
                                          scene.id,
                                          ...current.filter((id) => id !== scene.id),
                                        ]);
                                      }}
                                      disabled={savingTourNavigation}
                                      className="rounded-md border border-emerald-300 px-2 py-1 text-[10px] font-semibold text-emerald-700 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-300"
                                    >
                                      Set as starting room
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => moveTourScene(scene.id, -1)}
                                    disabled={index === 0 || savingTourNavigation || navigationChainSceneIds.includes(scene.id)}
                                    aria-label={`Move ${scene.title || "room"} up`}
                                    className="rounded-md border border-slate-300 px-2 py-1 text-[10px] font-semibold text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-slate-200"
                                  >
                                    Move up
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveTourScene(scene.id, 1)}
                                    disabled={index === tourSceneOrder.length - 1 || savingTourNavigation || navigationChainSceneIds.includes(scene.id)}
                                    aria-label={`Move ${scene.title || "room"} down`}
                                    className="rounded-md border border-slate-300 px-2 py-1 text-[10px] font-semibold text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-slate-200"
                                  >
                                    Move down
                                  </button>
                                </div>
                              </div>

                              {propertyId && (
                                <div className="mt-4">
                                  <PanoramaClickPreview
                                    key={`${propertyId}-${scene.id}`}
                                    imageUrl={`${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/scenes/${encodeURIComponent(scene.id)}/image`}
                                    onPlace={(coordinates) =>
                                      addVisualNavigationHotspotForScene(
                                        scene.id,
                                        navigationTargetDrafts[scene.id] || "",
                                        navigationLabelDrafts[scene.id] || "",
                                        coordinates
                                      )
                                    }
                                    disabled={
                                      savingTourNavigation ||
                                      !isActiveSource ||
                                      !destinationSceneId ||
                                      hotspots.length >= 20
                                    }
                                  />
                                </div>
                              )}

                              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    From
                                  </label>
                                  <input
                                    type="text"
                                    readOnly
                                    value={scene.title || "Untitled room"}
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                  />
                                </div>

                                <div>
                                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    To
                                  </label>
                                  <select
                                    value={destinationSceneId}
                                    onChange={(event) =>
                                      setNavigationTargetDrafts((current) => ({
                                        ...current,
                                        [scene.id]: event.target.value,
                                      }))
                                    }
                                    disabled={savingTourNavigation || !isActiveSource}
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                  >
                                    <option value="">Choose destination</option>
                                    {savedTourScenes
                                      .filter(
                                        (target) =>
                                          target.id !== scene.id &&
                                          !navigationChainSceneIds.includes(target.id)
                                      )
                                      .map((target) => (
                                        <option key={target.id} value={target.id}>
                                          {target.title || "Untitled room"}
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              </div>

                              <label className="mt-3 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                                New arrow label
                              </label>
                              <input
                                type="text"
                                maxLength={80}
                                value={navigationLabelDrafts[scene.id] || ""}
                                onChange={(event) =>
                                  setNavigationLabelDrafts((current) => ({
                                    ...current,
                                    [scene.id]: event.target.value,
                                  }))
                                }
                                placeholder="e.g. Enter the kitchen"
                                disabled={savingTourNavigation || !isActiveSource}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                              />

                              <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                                Choose a destination, then click this room&apos;s panorama where the arrow should appear.
                              </p>

                              <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700">
                                <h5 className="text-xs font-bold text-slate-800 dark:text-white">
                                  Existing arrows in this room
                                </h5>

                                {hotspots.length === 0 ? (
                                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                    No arrows have been added to this room yet.
                                  </p>
                                ) : (
                                  <div className="mt-3 space-y-3">
                                    {hotspots.map((hotspot, hotspotIndex) => (
                                      <div
                                        key={`${scene.id}-${hotspotIndex}`}
                                        className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                            Arrow {hotspotIndex + 1}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => removeNavigationHotspot(scene.id, hotspotIndex)}
                                            disabled={savingTourNavigation}
                                            className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                                          >
                                            Remove
                                          </button>
                                        </div>

                                        <label className="mt-2 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                          Destination capture point
                                        </label>
                                        <select
                                          value={hotspot.targetSceneId}
                                          onChange={(event) =>
                                            updateNavigationHotspot(
                                              scene.id,
                                              hotspotIndex,
                                              "targetSceneId",
                                              event.target.value
                                            )
                                          }
                                          disabled={savingTourNavigation}
                                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                        >
                                          <option value="">Choose a capture point</option>
                                          {savedTourScenes
                                            .filter((target) => target.id !== scene.id)
                                            .map((target) => (
                                              <option key={target.id} value={target.id}>
                                                {target.title || "Untitled room"}
                                              </option>
                                            ))}
                                        </select>

                                        <label className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                          Arrow label
                                        </label>
                                        <input
                                          type="text"
                                          maxLength={80}
                                          value={hotspot.text}
                                          onChange={(event) =>
                                            updateNavigationHotspot(
                                              scene.id,
                                              hotspotIndex,
                                              "text",
                                              event.target.value
                                            )
                                          }
                                          disabled={savingTourNavigation}
                                          placeholder="e.g. Enter the kitchen"
                                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                        />

                                        <div className="mt-3 grid grid-cols-2 gap-3">
                                          <div>
                                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                              Horizontal position (yaw)
                                            </label>
                                            <input
                                              type="number"
                                              min="-180"
                                              max="180"
                                              step="1"
                                              value={hotspot.yaw}
                                              onChange={(event) =>
                                                updateNavigationHotspot(
                                                  scene.id,
                                                  hotspotIndex,
                                                  "yaw",
                                                  event.target.value
                                                )
                                              }
                                              disabled={savingTourNavigation}
                                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                            />
                                          </div>

                                          <div>
                                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                              Vertical position (pitch)
                                            </label>
                                            <input
                                              type="number"
                                              min="-90"
                                              max="90"
                                              step="1"
                                              value={hotspot.pitch}
                                              onChange={(event) =>
                                                updateNavigationHotspot(
                                                  scene.id,
                                                  hotspotIndex,
                                                  "pitch",
                                                  event.target.value
                                                )
                                              }
                                              disabled={savingTourNavigation}
                                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                            />
                                          </div>
                                        </div>

                                        <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                                          Yaw: -180 to 180. Pitch: -90 to 90.
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                    <button
                      type="button"
                      onClick={saveTourNavigation}
                      disabled={savingTourNavigation || savedTourScenes.length === 0}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#01163f] px-4 py-3 text-sm font-bold text-white hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#c9a227] dark:text-[#01163f]"
                    >
                      {savingTourNavigation && (
                        <Loader2 size={16} className="animate-spin" />
                      )}
                      {savingTourNavigation ? "Saving navigation..." : "Save navigation"}
                    </button>
                  </>
                )}
              </section>
            )}
            {tourError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                {tourError}
              </p>
            )}

            {tourSuccess && (
              <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                {tourSuccess}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setTourProperty(null);
                  setPanoramaFiles([]);
                  setPanoramaTitles([]);
                  setStartPanoramaScene(0);
                  setTourError("");
                  setTourSuccess("");
                }}
                disabled={uploadingTour}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>

              
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
