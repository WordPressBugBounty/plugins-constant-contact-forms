/******/ (function() { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 30:
/***/ (function() {

/**
 * Front-end form validation.
 *
 * @since 1.0.0
 */

window.CTCTSupport = {};
(function (window, app) {
  /**
   * @constructor
   *
   * @author Constant Contact
   * @since 1.0.0
   */
  app.init = function () {
    app.cache();
    app.bindEvents();
  };

  /**
   * Cache DOM elements.
   *
   * @author Constant Contact
   * @since 1.0.0
   */
  app.cache = function () {
    app.cache = {
      forms: []
    };
    var wrapper = document.querySelectorAll('.ctct-form-wrapper');
    if (wrapper.length) {
      wrapper.forEach(function (formWrapper) {
        var found = formWrapper.querySelector('form');
        if (found) {
          app.cache.forms.push(found);
        }
      });
    }
    app.cache.forms.forEach(function (form, index) {
      app.cache.forms[index].honeypot = form.querySelector('.ctct_usage_field');
      app.cache.forms[index].submitButton = form.querySelector('input[type=submit]');
      app.cache.forms[index].recaptcha = form.querySelector('.g-recaptcha');
    });
  };

  /**
   * Remove the ctct-invalid class from elements that have it.
   *
   * @author Constant Contact
   * @since 1.0.0
   */
  app.setAllInputsValid = function () {
    app.cache.forms.forEach(function (form) {
      var invalid = form.querySelectorAll('.ctct-invalid');
      Array.from(invalid).forEach(function (field) {
        field.classList.remove('ctct-invalid');
      });
    });
  };

  /**
   * Adds .ctct-invalid HTML class to inputs whose values are invalid.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} error AJAX response error object.
   * @param {object} form  Form the error belongs to. Defaults to the whole document.
   */
  app.processError = function (error) {
    var form = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : document;
    // If we have an id property set.
    if ('undefined' !== typeof error.id && error.id) {
      // The server reports the field's name attribute (e.g. email___<hash>); rendered element IDs
      // carry an extra instance/random suffix, so match on name, scoped to the submitted form.
      var invalid = form.querySelectorAll('[name="' + CSS.escape(error.id) + '"]');
      Array.from(invalid).forEach(function (theInvalid) {
        theInvalid.classList.add('ctct-invalid');
      });
    }
  };

  /**
   * Get a validation message for an email value the browser's native type="email" check lets through
   * but the server (and Constant Contact) will reject.
   *
   * @since 2.22.4
   *
   * Each rule mirrors a case constant_contact_is_valid_email() rejects on the server, so the browser
   * never blocks an address the server would accept.
   *
   * @param {string}  value    Email address entered.
   * @param {boolean} complete Whether the value is finished (blur/submit/page load). While the visitor is
   *                           still typing, rules that more typing could satisfy (e.g. "name@gmail" before
   *                           ".com") are skipped so the field doesn't flash red mid-entry.
   * @return {string} Error message, or empty string if no problem was found.
   */
  app.getEmailError = function (value) {
    var complete = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : true;
    var texts = window.ctctFrontendTexts || {};
    var at = value.lastIndexOf('@');
    var local = -1 === at ? value : value.slice(0, at);

    // e.g. test..ing@gmail.com, test@gmail..com
    if (/\.{2,}/.test(value)) {
      return texts.invalidEmailConsecutiveDots || 'Email addresses cannot contain two or more periods in a row.';
    }

    // e.g. .test@gmail.com, test.@gmail.com (the trailing case only once the "@" has been typed).
    if (local.startsWith('.') || -1 !== at && local.endsWith('.')) {
      return texts.invalidEmailLocalDots || 'The part of an email address before the @ cannot start or end with a period.';
    }

    // Missing/empty parts are left to the browser's native type="email" validation.
    if (!complete || -1 === at) {
      return '';
    }
    var domain = value.slice(at + 1);

    // e.g. username@domain (no dot), user@123.123.123.123 / user@gmail.123 (all-numeric ending).
    if (domain && (!domain.includes('.') || /\.\d+$/.test(domain))) {
      return texts.invalidEmailDomain || 'Please enter a complete domain after the @, such as example.com.';
    }
    return '';
  };

  /**
   * Flag an email field as invalid (or clear the flag) based on app.getEmailError().
   *
   * Uses setCustomValidity() so the browser treats the field as :invalid (no "valid" checkmark) and blocks
   * native submission with the message, plus the .ctct-invalid class for the plugin's error styling.
   *
   * @since 2.22.4
   *
   * @param {object}  field         Email input element.
   * @param {boolean} clearIfValid  Whether to remove an existing .ctct-invalid flag when the value is fine.
   *                                False on page load so server-side field errors are left in place.
   * @param {boolean} complete      Whether to run the checks that only apply to a finished value.
   *                                See app.getEmailError().
   */
  app.validateEmailField = function (field) {
    var clearIfValid = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : true;
    var complete = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : true;
    var message = app.getEmailError(field.value.trim(), complete);
    field.setCustomValidity(message);
    if (message) {
      field.classList.add('ctct-invalid');
      field.setAttribute('aria-invalid', 'true');
    } else if (clearIfValid) {
      field.classList.remove('ctct-invalid');
      field.removeAttribute('aria-invalid');
    }
  };

  /**
   * Check the value of the hidden honeypot field; disable form submission button if anything in it.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} event The change or keyup event triggering this callback.
   * @param {object} honeyPot The object for the actual input field being checked.
   * @param {object} submitButton The object for the submit button in the same form as the honeypot field.
   */
  app.checkHoneypot = function (event, honeyPot, submitButton) {
    // If there is text in the honeypot, disable the submit button.

    // Leaving this disabling in place because it should not be getting used by screen readers in the first place, and I feel it's going to help more than hurt to keep.
    if (0 < honeyPot.value.length) {
      submitButton.setAttribute('disabled', 'disabled');
    } else {
      submitButton.removeAttribute('disabled');
    }
  };

  /**
   * Ensures that we should use AJAX to process the specified form, and that all required fields are not empty.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} form object for the form being validated.
   * @return {boolean} False if AJAX processing is disabled for this form or if a required field is empty.
   */
  app.validateSubmission = function (form) {
    if ('on' !== form.getAttribute('data-doajax')) {
      return false;
    }
    var fields = form.querySelectorAll('[required]');
    Array.from(fields).forEach(function (field) {
      if (false === field.checkValidity()) {
        return false;
      }
    });
    return true;
  };

  /**
   * Prepends form with a message that fades out in 5 seconds.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} form object for the form a message is being displayed for.
   * @param {string} message The message content.
   * @param {string} classes Optional. HTML classes to add to the message wrapper.
   * @param {string} role Role attribute for accessibility.
   */
  app.showMessage = function (form, message) {
    var classes = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : '';
    var role = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 'log';
    var wrapper = form.parentElement;
    if (wrapper.querySelector('p.ctct-message')) {
      wrapper.querySelector('p.ctct-message').remove();
    }
    var message_tag = document.createElement('p');
    message_tag.setAttribute('class', 'ctct-message ' + classes);
    message_tag.setAttribute('role', role);
    message_tag.innerHTML = message;
    var dismiss_btn = document.createElement('button');
    dismiss_btn.setAttribute('class', 'button button-secondary ctct-dismiss ctct-dismiss-ajax-notice');
    dismiss_btn.setAttribute('aria-label', 'Dismiss notification');
    dismiss_btn.innerHTML = '&#10005;';
    message_tag.prepend(dismiss_btn);
    form.parentElement.prepend(message_tag);
    wrapper.querySelector('.ctct-dismiss-ajax-notice').addEventListener('click', function () {
      this.parentElement.remove();
    });
  };

  /**
   * Submits the actual form via AJAX.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} form object for the form being submitted.
   */
  app.submitForm = function (form) {
    var data = new FormData();
    var formData = new FormData(form);
    var formParams = new URLSearchParams(formData);
    data.append('action', 'ctct_process_form');
    data.append('data', formParams);
    var options = {
      method: 'POST',
      body: data
    };
    fetch(window.ajaxurl, options).then(function (response) {
      return response.json();
    }).then(function (response) {
      if ('undefined' === typeof response.status) {
        return false;
      }
      if ('success' !== response.status) {
        if (Array.isArray(response.errors)) {
          app.setAllInputsValid();
          response.errors.forEach(function (error) {
            return app.processError(error, form);
          });
        }
        app.showMessage(form, response.message, 'ctct-error', 'alert');
        return false;
      }
      form.style.display = 'none';
      // If we're here, the submission was a success; show message and reset form fields.
      app.showMessage(form, response.message, 'ctct-success', 'status');
      form.reset();
    })
    // Runs on success, on error responses and on failed requests, so the visitor can always try again.
    .finally(function () {
      return app.unlockForm(form);
    });
  };

  /**
   * Handle the form submission.
   *
   * @author Constant Contact
   * @since 1.0.0
   *
   * @param {object} event The submit event.
   * @param {object} form object for the current form being handled.
   * @return {boolean} False if unable to validate the form.
   */
  app.handleSubmission = function (event, form) {
    if (!app.validateSubmission(form)) {
      return false;
    }
    if (form.checkValidity()) {
      // Locked until the request finishes; see app.submitForm().
      app.lockForm(form);
      setTimeout(app.submitForm, 500, form);
    } else {
      // AJAX submissions call preventDefault(), which skips the browser's validation UI; show it explicitly.
      form.reportValidity();
    }
  };

  /**
   * Set up event bindings and callbacks.
   *
   * @author Constant Contact
   * @since 1.0.0
   */
  app.bindEvents = function () {
    app.cache.forms.forEach(function (form) {
      var thesubmit = form.querySelector('[type=submit]');
      var emailFields = form.querySelectorAll('input[type=email]');
      emailFields.forEach(function (emailField) {
        // Catch values re-populated after a failed submission or by browser autofill.
        app.validateEmailField(emailField, false, true);

        // While typing, only flag problems more typing can't fix; run the full check when leaving the field.
        emailField.addEventListener('input', function () {
          app.validateEmailField(emailField, true, false);
        });
        emailField.addEventListener('blur', function () {
          app.validateEmailField(emailField, true, true);
        });
      });
      thesubmit.addEventListener('click', function (event) {
        // Run the full check before the browser validates the form. Pressing Enter in a field submits
        // via a synthetic click on this button without blurring the field, so blur alone isn't enough.
        emailFields.forEach(function (emailField) {
          return app.validateEmailField(emailField, true, true);
        });
        var doingajax = form.getAttribute('data-doajax');
        if (doingajax && 'on' === doingajax) {
          event.preventDefault();

          // Ignore repeat clicks while the first submission is still in progress.
          if (app.isFormLocked(form)) {
            return;
          }
          app.handlerecaptcha(form);
        }
        app.handleSubmission(event, form);
      });
      if ('on' !== form.getAttribute('data-doajax')) {
        // Capture phase, so this runs before any other submit listener on the form (e.g. reCAPTCHA v3).
        form.addEventListener('submit', function (event) {
          return app.preventDuplicateSubmission(event, form);
        }, true);
      }
      form.honeypot.addEventListener('change', function (event) {
        app.checkHoneypot(event, form.honeypot, form.submitButton);
      });
      form.honeypot.addEventListener('keyup', function (event) {
        app.checkHoneypot(event, form.honeypot, form.submitButton);
      });
    });

    // A page restored from the back/forward cache keeps its DOM state, including a locked form.
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        app.cache.forms.forEach(function (form) {
          return app.unlockForm(form);
        });
      }
    });
  };

  /**
   * Block repeat submissions of a non-AJAX form while the first one is still loading.
   *
   * The submit event only fires once the browser's own validation passes, so a form with invalid fields
   * is never locked. The submit button isn't disabled: it carries the "ctct-submitted" name the server
   * requires, and a disabled button is left out of the posted data.
   *
   * @since 2.22.4
   *
   * @param {object} event The submit event.
   * @param {object} form  Form being submitted.
   */
  app.preventDuplicateSubmission = function (event, form) {
    if (app.isFormLocked(form)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    app.lockForm(form);
  };

  /**
   * Whether a submission of the form is already in progress.
   *
   * @since 2.22.4
   *
   * @param {object} form Form to check.
   * @return {boolean} True if locked by app.lockForm().
   */
  app.isFormLocked = function (form) {
    return 'true' === form.getAttribute('data-ctct-submitting');
  };

  /**
   * Mark a form as being submitted, so repeat submissions can be ignored.
   *
   * @since 2.22.4
   *
   * @param {object} form Form to lock.
   */
  app.lockForm = function (form) {
    form.setAttribute('data-ctct-submitting', 'true');
    form.setAttribute('aria-busy', 'true');
    form.classList.add('ctct-submitting');
    if (form.submitButton) {
      form.submitButton.setAttribute('aria-disabled', 'true');
    }
  };

  /**
   * Allow a form locked by app.lockForm() to be submitted again.
   *
   * @since 2.22.4
   *
   * @param {object} form Form to unlock.
   */
  app.unlockForm = function (form) {
    form.removeAttribute('data-ctct-submitting');
    form.removeAttribute('aria-busy');
    form.classList.remove('ctct-submitting');
    if (form.submitButton) {
      form.submitButton.removeAttribute('aria-disabled');
    }
  };

  /**
   * Custom handling within our validation file, for cases of reCAPTCHA v3 + AJAX submit.
   *
   * @param form Form being submitted.
   */
  app.handlerecaptcha = function (form) {
    if ('undefined' === typeof recaptchav3) {
      return;
    }
    if ('undefined' === typeof recaptchav3.site_key) {
      return;
    }
    if ('undefined' === typeof grecaptcha) {
      return;
    }
    grecaptcha.ready(function () {
      try {
        grecaptcha.execute(recaptchav3.site_key, {
          action: 'constantcontactsubmit'
        }).then(function (token) {
          var recaptchaResponse = document.createElement('input');
          recaptchaResponse.setAttribute('type', 'hidden');
          recaptchaResponse.setAttribute('name', 'g-recaptcha-response');
          recaptchaResponse.setAttribute('value', token);
          form.append(recaptchaResponse.cloneNode(true));
        });
      } catch (error) {
        console.log(error);
      }
    });
  };
  app.init();
})(window, window.CTCTSupport);

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	// getDefaultExport function for compatibility with non-harmony modules
/******/ 	__webpack_require__.n = function(module) {
/******/ 		var getter = module && module.__esModule ?
/******/ 			function() { return module['default']; } :
/******/ 			function() { return module; };
/******/ 		__webpack_require__.d(getter, { a: getter });
/******/ 		return getter;
/******/ 	};
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	// define getter/value functions for harmony exports
/******/ 	__webpack_require__.d = function(exports, definition) {
/******/ 		for(var key in definition) {
/******/ 			if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 				Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 			}
/******/ 		}
/******/ 	};
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	__webpack_require__.o = function(obj, prop) { return Object.prototype.hasOwnProperty.call(obj, prop); };
/******/ 	
/************************************************************************/
// This entry needs to be wrapped in an IIFE because it needs to be in strict mode.
!function() {
"use strict";
/* harmony import */ var _validation__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(30);
/* harmony import */ var _validation__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(_validation__WEBPACK_IMPORTED_MODULE_0__);

}();
/******/ })()
;
//# sourceMappingURL=ctct-plugin-frontend.js.map