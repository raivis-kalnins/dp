FROM php:8.4-apache-bookworm

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        libavif-dev libjpeg62-turbo-dev libpng-dev libwebp-dev libzip-dev msmtp \
    && docker-php-ext-configure gd --with-avif --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" gd exif zip \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite headers expires ssl

COPY dp.conf /etc/apache2/conf-enabled/dp.conf
COPY dp.ini /usr/local/etc/php/conf.d/dp.ini
