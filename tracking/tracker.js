(function() {
  'use strict';

  var API_URL = '';
  var STORAGE_KEY = 'bas_session_id';
  var customer = null;

  // Guard against double-init in SPAs
  if (window.BAS) return;

  /** UUID v4 generator — no external deps. */
  function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /** Get or create persistent session ID from localStorage. */
  function getSessionId() {
    var id = null;
    try { id = localStorage.getItem(STORAGE_KEY); } catch(e) { /* private mode */ }
    if (!id) {
      id = generateUUID();
      try { localStorage.setItem(STORAGE_KEY, id); } catch(e) { /* fallback: ephemeral */ }
    }
    return id;
  }

  /** Send event to backend. Fails silently — never breaks host page. */
  function sendEvent(eventType, metadata) {
    var payload = {
      sessionId: getSessionId(),
      eventType: eventType,
      page: window.location.pathname + window.location.search,
      metadata: metadata || null
    };
    if (customer) {
      payload.customer = customer;
    }

    try {
      var json = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        var blob = new Blob([json], { type: 'application/json' });
        navigator.sendBeacon(API_URL + '/api/events', blob);
      } else {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', API_URL + '/api/events', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(json);
      }
    } catch(e) {
      // Fail silently
    }
  }

  // Public API
  window.BAS = {
    track: function(eventType, metadata) {
      sendEvent(eventType, metadata);
    },
    identify: function(email, name, phone) {
      customer = { email: email };
      if (name) customer.name = name;
      if (phone) customer.phone = phone;
      sendEvent('submit_contact', { identified: true });
    },
    getSessionId: getSessionId
  };

  // Read API URL from script tag data attribute
  var scripts = document.getElementsByTagName('script');
  var currentScript = scripts[scripts.length - 1];
  var configUrl = currentScript.getAttribute('data-api-url');
  if (configUrl) {
    API_URL = configUrl.replace(/\/$/, '');
  }

  // Auto-track page view on load
  sendEvent('view_page');

})();
