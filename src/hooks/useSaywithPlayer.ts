
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { type SaywithData } from '@/app/fr/[id]/page';

interface SrtLine {
  startTime: number;
  endTime: number;
  text: string;
}

const parseSrt = (srtText: string): SrtLine[] => {
    if (!srtText) return [];
    const lines = srtText.trim().split(/\r?\n/);
    const entries: SrtLine[] = [];
    let i = 0;
    while (i < lines.length) {
        if (lines[i] && lines[i].match(/^\d+$/)) {
            i++;
            if (!lines[i]) continue;
            const timeMatch = lines[i].match(/(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/);
            if (timeMatch) {
                const [, h1, m1, s1, ms1, h2, m2, s2, ms2] = timeMatch.map(Number);
                const startTime = h1 * 3600 + m1 * 60 + s1 + ms1 / 1000;
                const endTime = h2 * 3600 + m2 * 60 + s2 + ms2 / 1000;
                i++;
                let text = '';
                while (i < lines.length && lines[i] && lines[i].trim() !== '') {
                    text += (text ? '\n' : '') + lines[i];
                    i++;
                }
                entries.push({ startTime, endTime, text });
            }
        }
        i++;
    }
    return entries;
};

const formatTextForDisplay = (text: string, maxWords: number = 4): string => {
    if (!text) return '';
    const words = text.split(/\s+/).filter(Boolean);
    if (maxWords <= 0) return words.join(' ');
    let formattedText = '';
    for (let i = 0; i < words.length; i++) {
        formattedText += words[i] + ' ';
        if ((i + 1) % maxWords === 0 && i < words.length - 1) {
            formattedText += '\n';
        }
    }
    return formattedText.trim();
};


export interface FontConfig {
  titleFont?: string;
  titleSize?: string;
  titleColor?: string;
  subtitleFont?: string;
  subtitleSize?: string;
  subtitleColor?: string;
  subtitleMaxWords?: number;
}

export interface SaywithPlayerData {
  mediaUrl: string;
  audioUrl: string;
  srtContent: string;
  name: string;
  mute?: boolean;
  fontConfig?: FontConfig | null;
  titleFont?: string | null;
  titleSize?: string | null;
  titleColor?: string | null;
  subtitleFont?: string | null;
  subtitleSize?: string | null;
  subtitleColor?: string | null;
  subtitleMaxWords?: number | null;
}

export const useSaywithPlayer = (data: SaywithPlayerData) => {
    const { mediaUrl, audioUrl, srtContent, name, mute } = data;
    const maxWords = typeof data.fontConfig?.subtitleMaxWords === 'number' && data.fontConfig.subtitleMaxWords > 0
      ? data.fontConfig.subtitleMaxWords
      : typeof data.subtitleMaxWords === 'number' && data.subtitleMaxWords > 0
      ? data.subtitleMaxWords
      : 4;
    const [isPlaying, setIsPlaying] = useState(false);
    const [subtitles, setSubtitles] = useState<SrtLine[]>([]);
    const [currentSubtitle, setCurrentSubtitle] = useState('');
    const [userInteracted, setUserInteracted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const videoRef = useRef<HTMLVideoElement>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const playerStateRef = useRef({ isPlaying: false });

    const isVideo = mediaUrl?.includes('.mp4') || mediaUrl?.includes('.mov') || mediaUrl?.includes('video');
    const useVideoAsAudioSource = isVideo && mute === false;

    useEffect(() => {
        playerStateRef.current.isPlaying = isPlaying;
    }, [isPlaying]);
    
    useEffect(() => {
        if (srtContent) {
            try {
                const parsedSubtitles = parseSrt(srtContent);
                setSubtitles(parsedSubtitles);
                setCurrentSubtitle(formatTextForDisplay(parsedSubtitles[0]?.text || '', maxWords));
            } catch (error) {
                console.error("Failed to parse SRT data", error);
                setCurrentSubtitle("Could not load subtitles.");
            }
        } else {
             setCurrentSubtitle(name.split(' ').join('\n'));
        }
    }, [srtContent, name, maxWords]);

    const playMedia = useCallback(() => {
        setIsPlaying(true);
    }, []);

    const pauseMedia = useCallback(() => {
        setIsPlaying(false);
    }, []);

    const handleInitialInteraction = useCallback((e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (!userInteracted) {
            setUserInteracted(true);
            const audioSource = useVideoAsAudioSource ? videoRef.current : audioRef.current;
            if (audioSource) {
                audioSource.currentTime = 0;
            }
            if (videoRef.current && !useVideoAsAudioSource) {
                videoRef.current.currentTime = 0;
            }
            setIsPlaying(true);
        } else {
            setIsPlaying(prev => !prev);
        }
    }, [userInteracted, useVideoAsAudioSource]);

    const seek = useCallback((delta: number) => {
        const audioSource = useVideoAsAudioSource ? videoRef.current : audioRef.current;
        if (audioSource) {
            const newTime = audioSource.currentTime + delta;
            audioSource.currentTime = Math.max(0, Math.min(newTime, audioSource.duration || 0));
        }
    }, [useVideoAsAudioSource]);

    const handleSeek = useCallback((value: number[]) => {
        const audioSource = useVideoAsAudioSource ? videoRef.current : audioRef.current;
        if (audioSource && audioSource.duration) {
          const newTime = (value[0] / 100) * audioSource.duration;
          audioSource.currentTime = newTime;
          setProgress(value[0]);
        }
    }, [useVideoAsAudioSource]);
    
    useEffect(() => {
        const video = videoRef.current;
        const audio = audioRef.current;
        const audioSource = useVideoAsAudioSource ? video : audio;

        if (!userInteracted) return;

        let isCancelled = false;

        const syncPlay = async () => {
            try {
                if (video) {
                    video.muted = !useVideoAsAudioSource;
                    await video.play();
                }
                if (audio) await audio.play();
                if (!isCancelled && !playerStateRef.current.isPlaying) {
                    setIsPlaying(true);
                }
            } catch (error) {
                if (!isCancelled && (error as DOMException).name !== 'AbortError') {
                    console.error("Error playing media:", error);
                    setIsPlaying(false);
                }
            }
        };

        if (isPlaying) {
            syncPlay();
        } else {
            video?.pause();
            audio?.pause();
        }

        return () => {
            isCancelled = true;
        }

    }, [isPlaying, userInteracted, useVideoAsAudioSource]);


    useEffect(() => {
        const onVisChange = () => {
            if (document.hidden && playerStateRef.current.isPlaying) {
                pauseMedia();
            }
        }
        document.addEventListener("visibilitychange", onVisChange);

        return () => {
            document.removeEventListener("visibilitychange", onVisChange);
        }
    }, [pauseMedia]);

    // Autoplay video in muted mode on initial mount (allowed by all browsers without user gesture)
    useEffect(() => {
        const video = videoRef.current;
        if (video) {
            video.loop = true;
            video.playsInline = true;
            video.preload = "auto";
            video.muted = true; // Required by all browsers for initial autoplay

            // Respect prefers-reduced-motion (Modern Web Guidance & WCAG 2.2)
            const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!prefersReducedMotion) {
                const startMutedAutoplay = async () => {
                    try {
                        await video.play();
                    } catch {
                        // Browser power saving blocked autoplay; #t=0.001 keeps real frame painted
                    }
                };
                startMutedAutoplay();
            }
        }
        const audio = audioRef.current;
        if (audio) {
            audio.loop = true;
        }
    }, [mediaUrl]);

    // Apply database mute setting once user interacts
    useEffect(() => {
        const video = videoRef.current;
        if (video && userInteracted) {
            video.muted = !useVideoAsAudioSource;
        }
    }, [userInteracted, useVideoAsAudioSource]);
    
    useEffect(() => {
        const audioSource = useVideoAsAudioSource ? videoRef.current : audioRef.current;
        if (!audioSource) return;

        const timeUpdateHandler = () => {
            const time = audioSource.currentTime;
            const dur = audioSource.duration;
            if (dur > 0) {
                setProgress((time / dur) * 100);
                setCurrentTime(time);
                if (duration !== dur) setDuration(dur);
            }

            if (srtContent) {
                 const activeLine = subtitles.find(line => time >= line.startTime && time < line.endTime);
                if (activeLine) {
                    const sentences = activeLine.text.match(/[^.!?]+[.!?]*/g) || [activeLine.text];
                    const srtDuration = activeLine.endTime - activeLine.startTime;
                    const timeIntoSrt = time - activeLine.startTime;
                    
                    if (sentences.length <= 2) {
                        setCurrentSubtitle(formatTextForDisplay(activeLine.text, maxWords));
                    } else {
                        const numChunks = Math.ceil(sentences.length / 2);
                        const chunkDuration = srtDuration / numChunks;
                        const currentChunkIndex = Math.floor(timeIntoSrt / chunkDuration);
                        const startIndex = currentChunkIndex * 2;
                        const endIndex = Math.min(startIndex + 2, sentences.length);
                        const textToShow = sentences.slice(startIndex, endIndex).join(' ');
                        setCurrentSubtitle(formatTextForDisplay(textToShow, maxWords));
                    }
                } else {
                    setCurrentSubtitle('');
                }
            }
        };

        const handleAudioEnd = () => {
            if (audioSource) audioSource.currentTime = 0;
            if (videoRef.current && !useVideoAsAudioSource) videoRef.current.currentTime = 0;
            if(playerStateRef.current.isPlaying) {
                playMedia();
            } else {
                pauseMedia();
            }
        };
        
        const handleLoadedMetadata = () => {
             setDuration(audioSource.duration);
        };

        audioSource.addEventListener('timeupdate', timeUpdateHandler);
        audioSource.addEventListener('ended', handleAudioEnd);
        audioSource.addEventListener('loadedmetadata', handleLoadedMetadata);

        return () => {
            if (audioSource) {
                audioSource.removeEventListener('timeupdate', timeUpdateHandler);
                audioSource.removeEventListener('ended', handleAudioEnd);
                audioSource.removeEventListener('loadedmetadata', handleLoadedMetadata);
            }
        };
    }, [subtitles, srtContent, useVideoAsAudioSource, duration, playMedia, pauseMedia]);
    
    return {
        isPlaying,
        currentSubtitle,
        userInteracted,
        progress,
        currentTime,
        duration,
        videoRef,
        audioRef,
        isVideo,
        useVideoAsAudioSource,
        handleInitialInteraction,
        handlePlayPause: handleInitialInteraction,
        seek,
        handleSeek,
        playMedia,
        pauseMedia,
    };
};
