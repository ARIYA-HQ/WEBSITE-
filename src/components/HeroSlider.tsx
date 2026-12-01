import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Import local images
import heroTable from '../assets/images/hero_table.jpg';
import heroFloral from '../assets/images/hero_floral.jpg';
import { EVENT_IMAGES } from '../config/eventImages';

const heroImages = [
    { src: EVENT_IMAGES.coupleReception, alt: 'Nigerian couple at a wedding reception' },
    { src: heroTable, alt: 'Decorated event table setting' },
    { src: heroFloral, alt: 'Floral arrangement for a celebration' },
];

export default function HeroSlider() {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setIndex((prev) => (prev + 1) % heroImages.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="absolute inset-0 z-0">
            {/* Crossfade (no "wait" mode) so there's never a frame without an image,
                which used to flash the white page background behind the white headline. */}
            <AnimatePresence initial={false}>
                <motion.img
                    key={index}
                    src={heroImages[index].src}
                    initial={{ opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                    className="absolute inset-0 w-full h-full object-cover brightness-50"
                    alt={heroImages[index].alt}
                    fetchPriority={index === 0 ? 'high' : undefined}
                />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />
        </div>
    );
}
