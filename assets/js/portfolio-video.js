/* Keep video downloads off the initial load, but show a preview near the viewport. */
(function () {
    'use strict';

    if (!('IntersectionObserver' in window)) return;

    var videos = document.querySelectorAll('video[data-preview-on-scroll]');
    if (!videos.length) return;

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;

            // Setting the preload hint does not interrupt a video being played.
            entry.target.preload = 'metadata';
            observer.unobserve(entry.target);
        });
    }, { rootMargin: '150px' });

    videos.forEach(function (video) {
        observer.observe(video);
    });
}());
