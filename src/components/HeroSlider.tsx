import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import heroTable from '../assets/images/hero_table.jpg';
import heroTableWebp from '../assets/images/hero_table.webp';
import heroFloral from '../assets/images/hero_floral.jpg';
import heroFloralWebp from '../assets/images/hero_floral.webp';
import { EVENT_IMAGES } from '../config/eventImages';

const heroImages = [
    { src: EVENT_IMAGES.coupleReception, webp: EVENT_IMAGES.coupleReception.replace('.jpg', '.webp'), alt: 'Nigerian couple at a wedding reception' },
    { src: heroTable, webp: heroTableWebp, alt: 'Decorated event table setting' },
    { src: heroFloral, webp: heroFloralWebp, alt: 'Floral arrangement for a celebration' },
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
                <motion.picture key={index} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5, ease: "easeInOut" }} className="absolute inset-0 w-full h-full">
                    <source srcSet={heroImages[index].webp} type="image/webp" />
                    <img
                        src={heroImages[index].src}
                        className="w-full h-full object-cover brightness-50"
                        alt={heroImages[index].alt}
                        fetchPriority={index === 0 ? 'high' : undefined}
                    />
                </motion.picture>
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />
        </div>
    );
}
