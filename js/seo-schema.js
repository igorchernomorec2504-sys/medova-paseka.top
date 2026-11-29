(function () {
  const SITE_URL = "https://medova-paseka.top";
  const CURRENCY = "UAH";
  const VALID_FROM = "2026-11-01";
  const BRAND_NAME = "Медова Пасіка";

  const shippingDetails = {
    "@type": "OfferShippingDetails",
    "shippingRate": {
      "@type": "MonetaryAmount",
      "value": "0",
      "currency": CURRENCY
    },
    "shippingDestination": {
      "@type": "DefinedRegion",
      "addressCountry": "UA"
    },
    "deliveryTime": {
      "@type": "ShippingDeliveryTime",
      "handlingTime": {
        "@type": "QuantitativeValue",
        "minValue": 0,
        "maxValue": 1,
        "unitCode": "DAY"
      },
      "transitTime": {
        "@type": "QuantitativeValue",
        "minValue": 1,
        "maxValue": 3,
        "unitCode": "DAY"
      }
    }
  };

  const hasMerchantReturnPolicy = {
    "@type": "MerchantReturnPolicy",
    "applicableCountry": "UA",
    "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
    "merchantReturnDays": 14,
    "returnMethod": "https://schema.org/ReturnByMail",
    "returnFees": "https://schema.org/ReturnShippingFees",
    "returnShippingFeesAmount": {
      "@type": "MonetaryAmount",
      "value": 0,
      "currency": CURRENCY
    }
  };

  const PRODUCTS_BY_FILE = {
    "sunflower.html": {
      sku: "MR01",
      name: "Мед соняшниковий — Медова Пасіка",
      description: "Натуральний соняшниковий мед власного збору з пасіки в с. Захарівка.",
      price: "250",
      availability: "https://schema.org/InStock"
    },
    "may.html": {
      sku: "MR02",
      name: "Мед Травневий — Медова Пасіка",
      description: "Натуральний весняний травневий мед з власної пасіки.",
      price: "350",
      availability: "https://schema.org/OutOfStock"
    },
    "walnut.html": {
      sku: "MR03",
      name: "Мед з волоським горіхом — Медова Пасіка",
      description: "Натуральний мед з додаванням добірного волоського горіха.",
      price: "150",
      availability: "https://schema.org/InStock"
    },
    "candles.html": {
      sku: "MR05",
      name: "Свічки з вощини — Медова Пасіка",
      description: "Свічки ручної роботи з 100% натурального бджолиного воску та вощини.",
      price: "40",
      availability: "https://schema.org/InStock"
    },
    "propolis.html": {
      sku: "MR06",
      name: "Прополіс — Медова Пасіка",
      description: "Натуральний бджолиний прополіс з власної пасіки.",
      price: "300",
      availability: "https://schema.org/InStock"
    },
    "pollen.html": {
      sku: "MR07",
      name: "Бджолиний пилок — Медова Пасіка",
      description: "Натуральний квітковий пилок (обніжжя) з сімейної пасіки.",
      price: "70",
      availability: "https://schema.org/OutOfStock"
    },
    "perga.html": {
      sku: "MR11",
      name: "Перга — Медова Пасіка",
      description: "Натуральна бджолина перга з власної пасіки в с. Захарівка.",
      price: "150",
      availability: "https://schema.org/InStock"
    }
  };

  function getFileName(pathname) {
    const clean = (pathname || "/").split("?")[0].split("#")[0];
    let decoded = clean;
    try {
      decoded = decodeURIComponent(clean);
    } catch (e) {}
    const last = decoded.split("/").pop() || "index.html";
    return last.trim().toLowerCase();
  }

  function buildOffer(price, availability) {
    return {
      "@type": "Offer",
      "url": window.location.href,
      "priceCurrency": CURRENCY,
      "price": String(price),
      "validFrom": VALID_FROM,
      "availability": availability,
      "shippingDetails": shippingDetails,
      "hasMerchantReturnPolicy": hasMerchantReturnPolicy
    };
  }

  function enrichExistingProduct(node, fallbackProduct) {
    if (!node || typeof node !== "object") return;

    if (Array.isArray(node)) {
      node.forEach((item) => enrichExistingProduct(item, fallbackProduct));
      return;
    }

    if (node["@type"] === "Product") {
      if (!node.offers && fallbackProduct) {
        node.offers = buildOffer(fallbackProduct.price, fallbackProduct.availability);
      } else if (node.offers) {
        const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
        offers.forEach((offer) => {
          if (!offer || typeof offer !== "object") return;
          if (!offer.validFrom) offer.validFrom = VALID_FROM;
          if (!offer.url) offer.url = window.location.href;

          if (!offer.shippingDetails) {
            offer.shippingDetails = shippingDetails;
          } else {
            const sds = Array.isArray(offer.shippingDetails)
              ? offer.shippingDetails
              : [offer.shippingDetails];
            sds.forEach((sd) => {
              if (!sd || typeof sd !== "object") return;
              if (!sd.shippingRate) sd.shippingRate = shippingDetails.shippingRate;
              if (!sd.shippingDestination) sd.shippingDestination = shippingDetails.shippingDestination;
              if (!sd.deliveryTime) sd.deliveryTime = shippingDetails.deliveryTime;
            });
          }

          if (!offer.hasMerchantReturnPolicy) {
            offer.hasMerchantReturnPolicy = hasMerchantReturnPolicy;
          } else {
            const policies = Array.isArray(offer.hasMerchantReturnPolicy)
              ? offer.hasMerchantReturnPolicy
              : [offer.hasMerchantReturnPolicy];
            policies.forEach((pol) => {
              if (!pol || typeof pol !== "object") return;
              if (!pol.returnShippingFeesAmount) {
                pol.returnShippingFeesAmount = hasMerchantReturnPolicy.returnShippingFeesAmount;
              }
            });
          }
        });
      }
    }

    Object.values(node).forEach((val) => enrichExistingProduct(val, fallbackProduct));
  }

  function run() {
    const fileName = getFileName(window.location.pathname);
    const matchedProduct = PRODUCTS_BY_FILE[fileName] || null;
    const existingScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));

    let foundProductSchema = false;

    existingScripts.forEach((scriptEl) => {
      try {
        const data = JSON.parse(scriptEl.textContent);
        const beforeStr = JSON.stringify(data);
        enrichExistingProduct(data, matchedProduct);
        const afterStr = JSON.stringify(data);
        if (beforeStr !== afterStr) {
          scriptEl.textContent = afterStr;
        }
        if (afterStr.includes('"Product"')) {
          foundProductSchema = true;
        }
      } catch (e) {}
    });

    if (!foundProductSchema && matchedProduct) {
      const productSchema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "sku": matchedProduct.sku,
        "name": matchedProduct.name,
        "description": matchedProduct.description,
        "brand": {
          "@type": "Brand",
          "name": BRAND_NAME
        },
        "offers": buildOffer(matchedProduct.price, matchedProduct.availability)
      };

      const newScript = document.createElement("script");
      newScript.type = "application/ld+json";
      newScript.textContent = JSON.stringify(productSchema);
      document.head.appendChild(newScript);
    } else if (!foundProductSchema && (fileName === "index.html" || fileName === "")) {
      const orgSchema = {
        "@context": "https://schema.org",
        "@type": "Store",
        "name": BRAND_NAME,
        "url": SITE_URL,
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Захарівка",
          "addressRegion": "Одеська область",
          "addressCountry": "UA"
        }
      };
      const orgScript = document.createElement("script");
      orgScript.type = "application/ld+json";
      orgScript.textContent = JSON.stringify(orgSchema);
      document.head.appendChild(orgScript);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
