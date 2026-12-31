"use client"

import CookieBanner from '@/components/cookie-banner';
import React from 'react';
import { IS_POKEBATTLER_SITE, ORIGINAL_SITE } from '../../lib/site';

/** pokechespin.pokebattler.com: no advertising, no statistics, no database, no cookies. */
const PokebattlerSitePolicy = () => (
  <div className="container mx-auto p-4 space-y-4 text-gray-800 max-w-2xl text-lg leading-relaxed dark:text-gray-200 dark:bg-gray-900">
    <h1 className="text-2xl font-bold mb-4">Privacy Policy</h1>
    <p>This is a trial fork of <a className="link" href={ORIGINAL_SITE}>PokéChespin</a>, run by <a className="link" href="https://www.pokebattler.com">Pokebattler</a>. It has no accounts, no advertising, no visitor statistics and no cookies.</p>

    <h2 className="text-xl font-bold mt-4">What stays in your browser</h2>
    <p>Your settings, your imported or edited Pokémon and moves, and your challenge completions are kept in the local storage of your browser. They are not sent to us.</p>

    <h2 className="text-xl font-bold mt-4">What is sent</h2>
    <ul className="list-disc list-inside">
      <li>When the Pokebattler server calculates, the chosen Pokémon, moves, levels and battle settings go to it. Nothing says who you are.</li>
      <li>Only if you import from a Pokebox: the Pokebattler name or number you typed goes to the Pokebattler server, which answers with that public profile. The name or number stays in your browser until you remove it.</li>
      <li>Like every web server, ours see the IP address and browser type of a request and keep them for a while in their logs, to run and protect the service.</li>
      <li>Game data and pictures are loaded from pokemon-go-api.github.io, i.imgur.com, github.com and soloraidarchive.github.io. These sites see the same of your request.</li>
    </ul>
  </div>
);

const PrivacyPolicy = () => {
  if (IS_POKEBATTLER_SITE) return <PokebattlerSitePolicy />;
  return (
    <div className="container mx-auto p-4 space-y-4 text-gray-800 max-w-2xl text-lg leading-relaxed text-justify dark:text-gray-200 dark:bg-gray-900">
      <h1 className="text-2xl font-bold mb-4">Privacy Policy</h1>
      <p>We value your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we handle your personal data when you visit our website.</p>
      
      <h2 className="text-xl font-bold mt-4">What Data We Collect</h2>
      <p>We may collect the following data:</p>
      <ul className="list-disc list-inside">
        <li>IP address</li>
        <li>Device information (e.g., device type, operating system, browser type)</li>
        <li>Geolocation data (e.g., country)</li>
        <li>Pages visited and links clicked</li>
        <li>Challenge completions</li>
      </ul>

      <h2 className="text-xl font-bold mt-4">What data we DONT collect</h2>
      <p>We do not collect anything related to your local storage. </p>
      
      <h2 className="text-xl font-bold mt-4">How We Use Your Data</h2>
      <p>We use the collected data to:</p>
      <ul className="list-disc list-inside">
        <li>Analyze website traffic and usage</li>
        <li>Improve our website and services</li>
        <li>Ensure the security of our website</li>
      </ul>
      
      <h2 className="text-xl font-bold mt-4">Your Rights</h2>
      <p>You have the right to:</p>
      <ul className="list-disc list-inside">
        <li>Access the personal data we hold about you</li>
        <li>Request the correction of inaccurate data</li>
        <li>Request the deletion of your data</li>
        <li>Object to the processing of your data</li>
      </ul>
      
      <h2 className="text-xl font-bold mt-4">Contact Us</h2>
      <p>If you have any questions about this privacy policy or our data practices, please contact us at <a href="mailto:javiskorpion@gmail.com">javiskorpion@gmail.com</a>.</p>
      
      <CookieBanner />
    </div>
  );
};

export default PrivacyPolicy;