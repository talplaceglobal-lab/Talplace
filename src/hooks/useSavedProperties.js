
"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "homebaze_saved_properties";

export default function useSavedProperties() {
  const [savedProperties, setSavedProperties] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Load saved properties from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        setSavedProperties(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Failed to load saved properties:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(savedProperties)
      );
    } catch (error) {
      console.error("Failed to save properties:", error);
    }
  }, [savedProperties, loaded]);

  // Check if a property is saved
  const isSaved = (propertyId) => {
    return savedProperties.includes(propertyId);
  };

  // Save / unsave a property
  const toggleSave = (propertyId) => {
    setSavedProperties((current) => {
      if (current.includes(propertyId)) {
        return current.filter((id) => id !== propertyId);
      }

      return [...current, propertyId];
    });
  };

  // Remove a property
  const removeSaved = (propertyId) => {
    setSavedProperties((current) =>
      current.filter((id) => id !== propertyId)
    );
  };

  // Remove everything
  const clearSaved = () => {
    setSavedProperties([]);
  };

  return {
    savedProperties,
    savedCount: savedProperties.length,
    isSaved,
    toggleSave,
    removeSaved,
    clearSaved,
    loaded,
  };
}
