// One entry per case study. The slug is the page address: /work/<slug>/.
// seoTitle and description are what Google shows. Each section holds text, features or steps.
export const caseStudies = [
  {
    "slug": "lily-charmed",
    "client": "Lily Charmed",
    "type": "Shopify",
    "field": "Jewellery",
    "role": "Shopify developer, Encoders Studio",
    "stack": "Shopify, Liquid, page metafields",
    "service": "shopify-development",
    "liveUrl": "https://lilycharmed.com/pages/encyclopedia",
    "keyword": "shopify metafields example",
    "seoTitle": "Shopify Metafields Example: Lily Charmed Case Study",
    "description": "How one Shopify page template and two metafields let Lily Charmed’s team publish, sort and order an encyclopedia of charm meanings without a developer.",
    "h1": "A Shopify encyclopedia the team runs without a developer",
    "summary": "Lily Charmed sells jewellery with meaning behind it, and its charm encyclopedia explains each one. I built the template and metafield setup that lets editors add, categorise and order articles from the Shopify page editor.",
    "alt": "Gold heart charm on an open botanical book, with a row of small gold charms beside it",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Shoppers looking for a charm often want to know what it stands for. Lily Charmed answers that with an encyclopedia: one article per charm, grouped under headings such as Seasonal, Love & Luck and Celestial. It works well for shoppers, and every article is another page that search engines can find."
      },
      {
        "title": "What was getting in the way",
        "text": "The more articles there were, the harder it was to run. Each new one needed a layout rebuilt, a card added to the right listing and a menu entry made by hand. Moving an article up the page meant rearranging the listing around it. The same fact, such as which category a charm belonged to, lived in several places at once."
      },
      {
        "title": "What I built",
        "features": [
          "One page template for every article, so editors add words and pictures and the design looks after itself.",
          "A category metafield on each page. The theme reads it to build the category tabs and the lists beneath them.",
          "An order number on each page. Editors change the number and the card moves.",
          "Category filtering on the encyclopedia page, driven by the same metafield, so the tabs and the lists cannot disagree."
        ]
      },
      {
        "title": "How publishing works now",
        "steps": [
          "Create a page in Shopify and assign the encyclopedia template",
          "Set its category in the metafield",
          "Give it an order number",
          "Publish. The card appears in the right tab, in the right place"
        ]
      },
      {
        "title": "Why metafields and not an app",
        "text": "The encyclopedia needed two extra facts per page, not a new system. Metafields keep those facts with the page they describe, they come with Shopify, and there is no monthly fee or extra script on the storefront. The trade-off is that someone has to write the theme code once, which is the part I did."
      },
      {
        "title": "What changed",
        "text": "Editors no longer keep a separate category list or add each article to a menu. Publishing, categorising and reordering all happen on the page they are already editing. The visible result is an encyclopedia that can keep growing without its structure needing attention."
      }
    ],
    "faq": [
      {
        "question": "Can Shopify pages have metafields, or only products?",
        "answer": "Pages can have them too, along with products, variants, collections, customers and orders. This project uses page metafields."
      },
      {
        "question": "Can I sort Shopify content by a metafield?",
        "answer": "In your own theme code, yes. A numeric metafield can decide the order in which the theme lists pages. That is how article order works here."
      },
      {
        "question": "Will metafields slow my store down?",
        "answer": "Two text or number fields per page are light. They are read on Shopify’s side before the page is sent."
      }
    ]
  },
  {
    "slug": "project-faster",
    "client": "Project Faster",
    "type": "Shopify",
    "field": "Motorcycle parts",
    "role": "Shopify developer, Encoders Studio",
    "stack": "Shopify, Liquid, variants, line item properties",
    "service": "shopify-development",
    "liveUrl": "",
    "keyword": "shopify line item properties",
    "seoTitle": "Shopify Line Item Properties: Project Faster Case Study",
    "description": "Custom Shopify product options that change with the chosen finish, and carry every customer request through the cart to the order. A parts store case study.",
    "h1": "Custom product options that reach the order intact",
    "summary": "Project Faster makes billet motorcycle parts in several finishes. I built product templates that show the right choices for each finish and carry what the customer asked for all the way to the order.",
    "alt": "Gold machined swing arm on a workbench with silver, black and gold finish samples",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "A swing arm can be raw, polished, black or a colour. Some finishes open up more choices, and some jobs need a note from the customer, such as a colour to match. These are expensive, made-to-fit parts, so a missed detail is costly for both sides."
      },
      {
        "title": "What was getting in the way",
        "text": "A standard product page shows every option to everyone. That leaves shoppers guessing which choices apply to them, and it gives the shop no dependable place to find a special request. When the page cannot ask the right question, the answer ends up in an email thread."
      },
      {
        "title": "What I built",
        "features": [
          "Dedicated product templates for selected collections, so parts that need extra controls get them and simple parts stay simple.",
          "Options that respond to the finish. Choose one and only its colours and fields appear.",
          "A request field where the finish calls for one.",
          "A cart that repeats the choices back, so the customer can check them before paying.",
          "The same details saved on the order, ready for the person making or packing the part."
        ]
      },
      {
        "title": "How a choice travels",
        "steps": [
          "The shopper picks a finish",
          "The page shows the colours and fields for that finish",
          "Their answers join the item in the cart",
          "The order lists them beside the part"
        ]
      },
      {
        "title": "Variants or line item properties?",
        "text": "Finishes that affect price or stock belong in Shopify variants, because Shopify tracks those. A colour note or a personal request does neither, so it travels as a line item property: a labelled answer attached to that one item. Using each for its own job keeps the catalogue tidy and the order complete."
      },
      {
        "title": "What changed",
        "text": "Customers see only the choices that apply to the part in front of them, and can check them in the cart. The team reads the finish and the request on the order itself. Collections can have their own controls without a separate theme."
      }
    ],
    "faq": [
      {
        "question": "What is a line item property in Shopify?",
        "answer": "A labelled piece of information attached to one item in the cart, such as an engraving or a colour note. It shows in the cart and on the order."
      },
      {
        "question": "Can line item properties change the price?",
        "answer": "Not by themselves. If a choice should cost more, it usually belongs in a variant or needs a different approach."
      },
      {
        "question": "Do I need an app for custom product options?",
        "answer": "Not always. If your rules are clear and stable, theme code can handle them without a monthly fee. If you change rules every week, an app may suit you better."
      }
    ]
  },
  {
    "slug": "four-wheel-freedom",
    "client": "Four Wheel Freedom",
    "type": "Shopify",
    "field": "Off-road parts",
    "role": "Shopify developer, Encoders Studio",
    "stack": "Shopify",
    "service": "shopify-development",
    "liveUrl": "https://fourwheelfreedom.com/",
    "keyword": "shopify auto parts store example",
    "seoTitle": "Shopify Auto Parts Store Example: Four Wheel Freedom",
    "description": "How a Shopify store for off-road parts lets shoppers browse by vehicle, by product or by service, for a 4x4 workshop in Cochrane, Alberta.",
    "h1": "A Shopify parts store you can shop by truck",
    "summary": "Four Wheel Freedom sells off-road parts and runs a 4x4 workshop in Cochrane. Its Shopify store lets people start from the vehicle they drive, the part they want or the service they need.",
    "alt": "Lifted off-road truck with recovery gear beside a campfire in the mountains at dusk",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Parts buyers rarely know a product name. They know they drive a 2018 Tacoma and want to lift it. Four Wheel Freedom sells to those people online and also does the fabrication, suspension and differential work in its own shop, so one website has to serve both."
      },
      {
        "title": "The challenge",
        "text": "A long flat catalogue asks shoppers to check fitment themselves. Separate menus for every make, part and service can be just as confusing. The store needed a clear first question for each kind of visitor."
      },
      {
        "title": "How the store is organised",
        "features": [
          "Shop by Vehicle: Toyota, Jeep, Ford, Chevrolet, GMC, Ram, Nissan Xterra and Ineos, split into models and, for many, year ranges.",
          "Shop by Product: recovery gear, lighting, air compressors, wheels and tyres, overland gear and the brands the shop stocks.",
          "Service: fabrication, suspension and lift kits, differentials, custom lighting, and tyre and wheel work, kept apart from the catalogue.",
          "Best sellers, events and common questions on the homepage for people who are still looking around."
        ]
      },
      {
        "title": "Three ways in",
        "steps": [
          "“I drive a Tacoma” leads to its model and year range",
          "“I need recovery gear” leads to the product range",
          "“I want it fitted” leads to the workshop"
        ]
      },
      {
        "title": "Why vehicle pages matter for search",
        "text": "People search for parts with the vehicle in the phrase. A collection for each model and year range gives those searches a page of their own to land on, with a clear name and products that belong there. That is harder to do when everything sits in one filterable list."
      },
      {
        "title": "My part",
        "text": "I worked on this store as a Shopify developer at Encoders Studio. The design, catalogue and brand belong to Four Wheel Freedom."
      }
    ],
    "faq": [
      {
        "question": "Can Shopify handle shop by vehicle?",
        "answer": "Yes. Smaller catalogues can use a collection for each model and year range. Very large ones may need a fitment database or an app."
      },
      {
        "question": "Can one Shopify site sell parts and book services?",
        "answer": "Yes. Service pages sit beside the catalogue with their own calls to action, so neither gets in the other’s way."
      }
    ]
  },
  {
    "slug": "smiley-honey",
    "client": "Smiley Honey",
    "type": "Shopify",
    "field": "Food and gifts",
    "role": "Shopify developer, Encoders Studio",
    "stack": "Shopify",
    "service": "shopify-development",
    "liveUrl": "https://www.smileyhoney.com/",
    "keyword": "shopify food store example",
    "seoTitle": "Shopify Food Store Example: Smiley Honey Case Study",
    "description": "A Shopify store that sells raw Tupelo honey, honeycomb and gifts, and teaches shoppers what makes each jar different. See how the store is organised.",
    "h1": "A honey store that explains the jar before it sells it",
    "summary": "Smiley Honey sells raw Tupelo honey from Florida, along with honeycomb, samplers and gifts. The Shopify store pairs the shop with a honey school and recipes, because people buy this honey once they know why it is different.",
    "alt": "Honey pouring into a glass jar beside fresh honeycomb, with a river behind",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Supermarket honey is cheap and familiar. Tupelo honey is neither, so a shopper’s first question is why it costs more. Smiley Honey has good answers: where it comes from, how short the season is and how it tastes."
      },
      {
        "title": "The challenge",
        "text": "The store has to serve two people at once. One is a returning customer who wants their usual jar quickly. The other has never heard of Tupelo and needs a reason to try it. Push too much story at the first and you slow them down. Skip it for the second and they leave."
      },
      {
        "title": "How the store is organised",
        "features": [
          "Tupelo honey has its own place at the front of the menu, with the product and the story of its season side by side.",
          "Other ranges are grouped the way people shop: raw varieties, honeycomb, creamed honey, samplers, gifts and wellness.",
          "Size and type options on the product, so one page covers a small first try and a large refill.",
          "Customer ratings beside the products.",
          "Honey School, recipes and health articles, for people who are curious before they are ready to buy.",
          "A separate route for wholesale and co-packing enquiries."
        ]
      },
      {
        "title": "From curious to customer",
        "steps": [
          "A reader lands on a recipe or an article",
          "They learn what Tupelo is and why it is rare",
          "They find a small jar or a sampler to try",
          "They come back through best sellers or a larger size"
        ]
      },
      {
        "title": "Why content belongs in the store",
        "text": "Questions like “what is Tupelo honey” are asked long before “buy Tupelo honey”. Answering them on the same site means the shop is one click away when the reader is convinced, and it gives the store more to be found for than product names alone."
      },
      {
        "title": "My part",
        "text": "I worked on this store as a Shopify developer at Encoders Studio. The products, recipes and photography belong to Smiley Honey."
      }
    ],
    "faq": [
      {
        "question": "Is Shopify good for food products?",
        "answer": "It suits packaged food well: sizes, bundles, gifts and repeat orders are all standard. Check the shipping and labelling rules for your product and region."
      },
      {
        "question": "Should a small food brand have a blog?",
        "answer": "If shoppers have real questions about your product, yes. A few thorough answers do more than weekly filler."
      }
    ]
  },
  {
    "slug": "proficient-air-conditioning",
    "client": "Proficient Air",
    "type": "WordPress",
    "field": "Heating and cooling",
    "role": "WordPress developer, Encoders Studio",
    "stack": "WordPress",
    "service": "wordpress-development",
    "liveUrl": "https://www.proficientairconditioning.com/",
    "keyword": "hvac website design",
    "seoTitle": "HVAC Website Design Case Study: Proficient Air, WordPress",
    "description": "How a WordPress website for a San Antonio HVAC company organises cooling, heating and memberships so visitors can call or book in one step.",
    "h1": "An HVAC website built for the day the AC stops",
    "summary": "Proficient Air is a third-generation, family-run HVAC company in San Antonio. Its WordPress site is arranged around how people arrive: hot, in a hurry and looking for a number to call.",
    "alt": "Air conditioning unit with pressure gauges and a tool bag beside a stone house",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Most people look for an air conditioning company when theirs has just failed. They are on a phone, they are uncomfortable and they will call one of the first companies that looks trustworthy. A smaller group is planning a replacement and wants to compare."
      },
      {
        "title": "The challenge",
        "text": "Both groups use the same site. The urgent visitor needs a phone number and a booking button straight away. The planner needs to understand repair against replacement, financing and what a membership includes. The site has to serve the first without hiding the detail from the second."
      },
      {
        "title": "How the site is organised",
        "features": [
          "Cooling and Heating as the two main routes, each split into repair and installation.",
          "A page per service: AC repair, AC installation, commercial AC, air quality, duct replacement, heat pumps and furnaces.",
          "The phone number and Book Online in the header of every page.",
          "Memberships, financing and discounts as their own pages, for people comparing cost.",
          "A plain account of what happens after you book, and of the family and veteran values behind the company."
        ]
      },
      {
        "title": "What a visitor sees",
        "steps": [
          "The service and the city, in the first heading",
          "A way to call or book, without scrolling",
          "What the visit will involve",
          "Proof that the company is local and looks after people"
        ]
      },
      {
        "title": "Why one page per service",
        "text": "Someone who searches for furnace repair in San Antonio wants a page about exactly that. Separate service pages let each one answer its own questions, and they give Google a clear match for each search. One long services page has to compete for all of them at once."
      },
      {
        "title": "My part",
        "text": "I worked on this site as a WordPress developer at Encoders Studio. The brand, photography and service details belong to Proficient Air."
      }
    ],
    "faq": [
      {
        "question": "What should an HVAC website include?",
        "answer": "A phone number and booking link on every page, a page for each service, the areas you cover, reviews, and a clear explanation of what a visit costs or involves."
      },
      {
        "question": "Is WordPress a good choice for an HVAC company?",
        "answer": "Yes, if you want to add service and location pages yourself over time. It is widely supported, so you are not tied to one developer."
      },
      {
        "question": "How many pages does an HVAC site need?",
        "answer": "Start with one for each service you want calls for, plus home, about, reviews and contact. Add location pages only where you can say something true and specific."
      }
    ]
  },
  {
    "slug": "loc-appliance-repair",
    "client": "Local Appliance Repair",
    "type": "WordPress",
    "field": "Home services",
    "role": "WordPress developer, Encoders Studio",
    "stack": "WordPress",
    "service": "wordpress-development",
    "liveUrl": "https://locappliancerepair.com/",
    "keyword": "appliance repair website design",
    "seoTitle": "Appliance Repair Website Design: WordPress Case Study",
    "description": "A WordPress website for a Lake Norman appliance repair company, with pages by appliance, brand and town, and a repair request form that is easy to reach.",
    "h1": "An appliance repair site that starts with the broken thing",
    "summary": "Local Appliance Repair covers the Lake Norman area in North Carolina, for homes and businesses. Its WordPress site lets people start from the appliance, the brand or the town, then request a repair.",
    "alt": "Washing machine with its panel off and repair tools laid out in a family kitchen",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Nobody browses for appliance repair. The fridge is warm or the washer is full of water, and the person wants to know three things: do you fix this, do you come here, and how soon?"
      },
      {
        "title": "The challenge",
        "text": "There are many appliances, many brands and many towns. Put them all on one page and nobody finds theirs. Create a page for every combination and you get hundreds of near copies that help no one."
      },
      {
        "title": "How the site is organised",
        "features": [
          "Residential repairs by appliance: refrigerators, dishwashers, ovens, washers, dryers, ice makers, wine coolers and more.",
          "Commercial repairs kept separate, because a café losing trade has different worries.",
          "Brands on their own route, for people who search by the name on the door.",
          "Location pages for towns such as Cornelius, Charlotte, Davidson, Huntersville and Mooresville.",
          "Free troubleshooting guides: no cooling, won’t drain, slow to dry, and whether to repair or replace.",
          "A request form and a click-to-call number within reach throughout."
        ]
      },
      {
        "title": "From problem to booking",
        "steps": [
          "Find the appliance, brand or town",
          "Check the quick fixes, if it might be simple",
          "Send the request or call",
          "Get a call back to arrange the visit"
        ]
      },
      {
        "title": "Why give away free fixes",
        "text": "A guide to a washer that will not drain helps people who would never have paid for a visit. It also reaches people before they have chosen a repair company, and shows that this one is honest. When the fix does not work, the number is on the same page."
      },
      {
        "title": "My part",
        "text": "I worked on this site as a WordPress developer at Encoders Studio. The business details and service areas belong to Local Appliance Repair."
      }
    ],
    "faq": [
      {
        "question": "Do repair companies need a page for each town?",
        "answer": "Only for towns you truly serve, and only when the page says something specific to that town. Copies with the name swapped tend not to rank."
      },
      {
        "question": "What should the request form ask?",
        "answer": "As little as possible: the appliance, the problem, the town and a phone number. Everything else can wait for the call."
      }
    ]
  },
  {
    "slug": "rustic-wood-floor-supply",
    "client": "Rustic Wood Floor Supply",
    "type": "WordPress",
    "field": "Flooring",
    "role": "WordPress developer, Encoders Studio",
    "stack": "WordPress",
    "service": "wordpress-development",
    "liveUrl": "https://rusticwoodfloorsupply.com/",
    "keyword": "flooring website design",
    "seoTitle": "Flooring Website Design Case Study: WordPress Supplier Site",
    "description": "How a WordPress site for a wholesale hardwood flooring supplier organises products, 20 brands and four store locations, and turns browsing into quote requests.",
    "h1": "A flooring supplier site for people who buy by the pallet",
    "summary": "Rustic Wood Floor Supply sells hardwood flooring and everything needed to lay and finish it, from stores in Atlanta, Boise, Lawrenceville and Spokane. The WordPress site helps trade buyers find products fast and ask for a price.",
    "alt": "Sunlit oak floor being finished, with sample boards and a floor machine",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "A flooring contractor and a homeowner shop differently. The contractor knows the brand and wants stock and a trade price. The homeowner is still deciding between solid and engineered wood. Both end up on the same website."
      },
      {
        "title": "The challenge",
        "text": "Wholesale prices depend on quantity, so a simple add to basket does not fit. The range is also wide: flooring, adhesives, finishes, sandpaper, machines and fasteners, from about twenty brands. Visitors need to narrow that down quickly and then talk to someone."
      },
      {
        "title": "How the site is organised",
        "features": [
          "Flooring by type: solid unfinished, solid prefinished, engineered and luxury vinyl plank.",
          "Sundries by job: adhesives, finishes, stains, fillers, moisture barriers, fasteners and equipment.",
          "A route for each brand, including Bona, Loba, Pallmann, Rubio Monocoat and Festool.",
          "A page for each of the four stores.",
          "Articles and a picture gallery for people still deciding.",
          "Quote requests as the main action, in place of a basket."
        ]
      },
      {
        "title": "How a buyer moves through",
        "steps": [
          "Start from a floor type, a job or a brand",
          "Check the detail or read a guide",
          "Choose the nearest store",
          "Ask for a quote with the quantity needed"
        ]
      },
      {
        "title": "Why quotes and not checkout",
        "text": "On a large order the price depends on volume, freight and stock at the nearest store. A quote request starts a conversation the sales team would need to have anyway. It also lets the site show the full range without publishing prices that would be wrong for most buyers."
      },
      {
        "title": "My part",
        "text": "I worked on this site as a WordPress developer at Encoders Studio. Product information and branding belong to Rustic Wood Floor Supply."
      }
    ],
    "faq": [
      {
        "question": "Does a flooring supplier need an online shop?",
        "answer": "Not always. If prices depend on quantity and delivery, a clear catalogue with quote requests often fits better."
      },
      {
        "question": "Can WordPress manage a large product catalogue?",
        "answer": "Yes, when products follow a consistent template and are grouped by type, use and brand."
      }
    ]
  },
  {
    "slug": "saoirse-consulting-healthcare",
    "client": "Saoirse Consulting & Coaching",
    "type": "WordPress",
    "field": "Consulting",
    "role": "WordPress developer, Encoders Studio",
    "stack": "WordPress",
    "service": "wordpress-development",
    "liveUrl": "https://saoirseconsultinghealthcare.com/",
    "keyword": "coaching website design",
    "seoTitle": "Coaching Website Design Case Study: Saoirse Consulting",
    "description": "A WordPress website for a leadership consultant and coach that separates consulting, coaching and mediation, and gives each visitor a clear next step.",
    "h1": "A coaching website that makes the first call easier",
    "summary": "Saoirse Consulting & Coaching works with leaders through consulting, one-to-one coaching, mediation and programmes. The WordPress site explains each service plainly and lets visitors get to know the person behind it.",
    "alt": "Two armchairs facing each other with tea and a notebook in a calm green room",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Hiring a coach or a mediator is a personal decision. People want to know what the work involves and, above all, who they would be talking to. Many arrive unsure which service they need."
      },
      {
        "title": "The challenge",
        "text": "Consulting, coaching and mediation overlap in conversation but differ in practice. Blend them together and the offer sounds vague. Split them too hard and a visitor with a messy, human problem does not know where to click."
      },
      {
        "title": "How the site is organised",
        "features": [
          "A homepage that leads with who the work is for: leaders who want to change how they and their teams work.",
          "Separate pages for consulting, coaching, and conflict resolution and mediation.",
          "Specialised programmes as their own page.",
          "An About page that carries real weight, because here the person is the product.",
          "A Work With Me page for people who are ready but unsure what to ask for.",
          "A blog and resources for people who need more time."
        ]
      },
      {
        "title": "How a visitor decides",
        "steps": [
          "Recognise their situation on the homepage",
          "Read about the service that sounds closest",
          "Meet the person on the About page",
          "Get in touch, with or without knowing the service they need"
        ]
      },
      {
        "title": "Why the About page matters most",
        "text": "On a shop, the product page does the persuading. On a coaching site it is the biography, because trust in the person comes before interest in the method. That page deserves a good portrait, a clear background and a direct way to reply."
      },
      {
        "title": "My part",
        "text": "I worked on this site as a WordPress developer at Encoders Studio. The words, portrait and services belong to Saoirse Consulting & Coaching."
      }
    ],
    "faq": [
      {
        "question": "What pages does a coaching website need?",
        "answer": "Home, About, a page for each service, a way to get in touch and some proof, such as testimonials or credentials. A blog is optional."
      },
      {
        "question": "Should I show prices?",
        "answer": "If your prices are fixed, showing at least a starting point saves time for everyone. If each engagement is different, explain how you price it."
      }
    ]
  },
  {
    "slug": "frank-money",
    "client": "Frank",
    "type": "WordPress",
    "field": "Life insurance",
    "role": "WordPress developer, Encoders Studio",
    "stack": "WordPress",
    "service": "wordpress-development",
    "liveUrl": "https://frankmoney.ca/",
    "keyword": "insurance website design",
    "seoTitle": "Insurance Website Design Case Study: Frank, WordPress",
    "description": "How a Canadian life insurance website uses plain language, life-stage pages and a short estimate to help people work out how much cover they need.",
    "h1": "A life insurance website that talks like a person",
    "summary": "Frank explains life insurance to Canadians in plain English. The WordPress site answers the questions people are embarrassed to ask, then offers a quick estimate of the cover they might need.",
    "alt": "Coral umbrella and a family row of rain boots outside a warmly lit home",
    "size": [
      1146,
      760
    ],
    "sections": [
      {
        "title": "The situation",
        "text": "Most people know they should think about life insurance and would rather not. The subject is uncomfortable, the words are unfamiliar and many websites ask for a phone number before they explain anything."
      },
      {
        "title": "The challenge",
        "text": "The site has to teach without lecturing and lead to an action without pressure. It also has to meet people at different moments. New parents, new homeowners and people who work for themselves ask the same question for different reasons."
      },
      {
        "title": "How the site is organised",
        "features": [
          "Plain questions as headings: what it does, how much you might need and which kind makes sense.",
          "Life-stage pages for a new child, a first home, a shared life, self-employment, running a business and your fifties.",
          "Frank Explains, a set of guides such as term against permanent cover.",
          "Get Your Number, a short estimate that is offered from every page.",
          "A clear promise beside it: about three minutes, with no email or phone number needed."
        ]
      },
      {
        "title": "How the estimate fits in",
        "steps": [
          "Read a little, or go straight to the estimate",
          "Answer a few questions about your life",
          "Get a starting figure, with no sign-up",
          "Choose whether to read on or talk to someone"
        ]
      },
      {
        "title": "Why not ask for an email first",
        "text": "An email gate collects more addresses and loses more people. For a subject where trust is low, giving the answer first is the stronger opening. Saying how long it takes, and what will not be asked, removes the two usual reasons to leave."
      },
      {
        "title": "My part",
        "text": "I worked on this site as a WordPress developer at Encoders Studio. The brand, writing and insurance content belong to Frank."
      }
    ],
    "faq": [
      {
        "question": "What makes an insurance website trustworthy?",
        "answer": "Plain language, clear details about who is behind it, no surprise requests for personal information, and honest limits on what an online estimate can tell you."
      },
      {
        "question": "Can WordPress run a calculator or quote tool?",
        "answer": "Yes. Simple estimates can be built into the page. Live quotes need a connection to the insurer or a quoting service."
      }
    ]
  },
  {
    "slug": "echo-stream",
    "client": "EchoStream",
    "type": "Web app",
    "field": "Reviews platform",
    "role": "Full-stack development",
    "stack": "React, Node.js, Express, MongoDB, Tailwind CSS",
    "service": "saas-development",
    "liveUrl": "https://echo-stream.org/",
    "keyword": "review management saas",
    "seoTitle": "Building a Review Management SaaS with MERN: EchoStream",
    "description": "Inside EchoStream, a review platform built with React, Node, Express and MongoDB: storefront widgets, team permissions, email campaigns and admin tools.",
    "h1": "A review platform, from the widget to the admin desk",
    "summary": "EchoStream lets store owners collect customer reviews, reply to them and show them in a widget that matches their brand. I built the owner and admin workspaces, the API, the database models and the storefront widget.",
    "alt": "Phone with a five-star review form on a pottery shop counter, and reviews on a laptop",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Good reviews are scattered. Some arrive by email, some sit on Google and some are never asked for. Getting them onto a product page in a way that suits the brand usually means design work each time. And once a store has staff, someone has to decide who may reply, hide or publish."
      },
      {
        "title": "What it had to do",
        "text": "Store owners needed one place to gather, answer and display reviews. Behind them, the people running the service needed to support many stores without being able to do everything in all of them. That makes it two products that share one database."
      },
      {
        "title": "What I built",
        "features": [
          "A public review form and a storefront widget that loads separately from the dashboard, so a store page never waits for it.",
          "A widget catalogue and a Design Lab, where owners pick a layout and match its colours and type.",
          "Store workspaces for reviews, replies, products, analytics and review request emails.",
          "Import from a Google listing using its Place ID.",
          "Staff invitations with role presets, and permissions checked at the API, not only hidden in the interface.",
          "A separate platform workspace for support, store status, accounts and subscriptions."
        ]
      },
      {
        "title": "How a review travels",
        "steps": [
          "A customer fills in the public form",
          "The review is saved against the store and product",
          "The owner replies or changes its visibility",
          "The widget shows it on the storefront"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "The widget is its own small app because it runs on other people’s websites and has to stay light. Every query is scoped to a store, so one store cannot read another’s data. Products can appear by themselves when their first review arrives, which spares owners a setup step."
      },
      {
        "title": "Where it stands",
        "text": "EchoStream is live and can be installed from the browser as an app. It needs a connection: it does not work offline. The pictures here use sample reviews."
      }
    ],
    "faq": [
      {
        "question": "Can a review widget work on any website?",
        "answer": "On any site that allows a script or an embed, which includes Shopify and WordPress. Some website builders restrict them on cheaper plans."
      },
      {
        "question": "Is MERN a good choice for a SaaS product?",
        "answer": "It suits products with lots of interaction and changing data shapes. One language across the whole stack also keeps a small team quick."
      },
      {
        "question": "What is multi-tenant software?",
        "answer": "One application that serves many customers while keeping each one’s data separate. In EchoStream, each store is a tenant."
      }
    ]
  },
  {
    "slug": "leadstride",
    "client": "LeadStride",
    "type": "Web app",
    "field": "Sales CRM",
    "role": "Full-stack development",
    "stack": "Next.js, NestJS, MongoDB, TypeScript",
    "service": "saas-development",
    "liveUrl": "https://lead-stride.vercel.app/",
    "keyword": "custom crm development",
    "seoTitle": "Custom CRM Development Case Study: LeadStride, Next.js",
    "description": "How LeadStride brings leads, companies, pipelines and reports into one sales CRM, with CSV import and team permissions. Built with Next.js and NestJS.",
    "h1": "A sales CRM for teams leaving the spreadsheet",
    "summary": "LeadStride keeps companies, contacts, deals and follow-ups in one workspace for B2B sales teams. I worked across the Next.js interface, the NestJS API and the MongoDB data behind it.",
    "alt": "Sales pipeline board on a wide monitor in an evening office",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Sales teams often start in a spreadsheet, and it works until there are three people in it. Then deals are copied twice, nobody knows who called last and the manager keeps a second sheet to see what is going on."
      },
      {
        "title": "What it had to do",
        "text": "The CRM had to hold the same information as the spreadsheet without feeling slower. It also had to accept the old data, because nobody retypes a thousand contacts. And it needed to show each person what matters to them: their own leads for a rep, the whole picture for a manager."
      },
      {
        "title": "What I built",
        "features": [
          "A lead grid with search, filters, saved lists and assignment.",
          "A pipeline board with stages each team sets for itself. The grid and the board show the same deals.",
          "CSV import in three steps: choose the file, match the columns, check the summary. It accepts Nutshell and Excel exports.",
          "Companies and people with their own directories, linked to their deals.",
          "Reports on stage conversion, revenue, lead sources, weekly activity and each rep.",
          "Invitations that set role, team, visible data and permitted pipelines."
        ]
      },
      {
        "title": "How a deal moves",
        "steps": [
          "Import or add the lead",
          "Assign it to a rep and a pipeline",
          "Work it through the stages, with tasks for the next step",
          "See it in the team’s reports"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "Import is part of the product and not a support task, because an empty CRM is the main reason people give up on one. Custom columns from the old file are kept and not dropped. Permissions cover both actions and data, so a rep can be allowed to export without seeing the whole company’s leads."
      },
      {
        "title": "Where it stands",
        "text": "LeadStride is deployed and can be explored. Calls, outgoing email and calendar sync depend on connecting a provider account. I make no claims here about sales results, because the workspace I show is a demonstration."
      }
    ],
    "faq": [
      {
        "question": "When is a custom CRM worth building?",
        "answer": "When your sales process is unusual, when per-seat fees have outgrown the value, or when the CRM has to work closely with your own systems. Otherwise an existing product is usually the better first step."
      },
      {
        "question": "Can you move data from our current CRM?",
        "answer": "If it can export CSV files, yes. The work is in matching columns and cleaning duplicates."
      },
      {
        "question": "How long does a custom CRM take?",
        "answer": "It depends on scope. Starting with leads, one pipeline and import gives you something useful before reports and integrations."
      }
    ]
  },
  {
    "slug": "aethertrace",
    "client": "AetherTrace",
    "type": "Desktop",
    "field": "Attendance",
    "role": "Desktop app and API development",
    "stack": "Rust, Tauri, Go, PostgreSQL, Next.js, SQLCipher",
    "service": "application-development",
    "liveUrl": "",
    "keyword": "offline attendance software",
    "seoTitle": "Offline Attendance Software Case Study: AetherTrace",
    "description": "A desktop and web attendance system that keeps recording when the internet drops, syncs later and lets staff explain idle time. Built with Rust and Go.",
    "h1": "Attendance software that keeps working offline",
    "summary": "AetherTrace records attendance on a desktop, keeps the data safe through a lost connection and gives staff a fair way to explain idle time. I built the desktop sync, the Go API and the web views for each role.",
    "alt": "Laptop showing a day timeline saved offline while a storm passes outside",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Attendance tools tend to assume two things: that the internet always works and that an idle keyboard means an idle person. Neither is true. A dropped connection can lose part of a day, and a long phone call can look like a break."
      },
      {
        "title": "What it had to do",
        "text": "The system had to keep records through an outage without losing or doubling them. It had to give employees a way to answer back, and managers a way to decide, with a lasting record of both. It had to place work in the right local day, whatever the shift."
      },
      {
        "title": "What I built",
        "features": [
          "A small desktop app in Rust and Tauri that saves events to an encrypted database on the computer.",
          "Sync in batches. An event is cleared only when the server confirms it, and the app waits longer between tries when the network is down.",
          "A Go service with PostgreSQL that receives the events and applies the rules.",
          "Web views in Next.js for employees, managers and HR, each showing only what that role should see.",
          "Idle time reviews: the employee explains, a manager decides and the day is corrected.",
          "Privacy Mode, which pauses new window, address and screenshot capture and shows the gap openly."
        ]
      },
      {
        "title": "How an idle period is settled",
        "steps": [
          "The app notes a gap in activity",
          "The employee adds a reason",
          "A manager with the right access approves or declines",
          "The day is updated and the decision is logged"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "The review and its log entry are saved together or not at all, so there is never a decision without a record. A claim is locked while someone reviews it, which stops two managers answering at once. Approved idle time becomes neutral and not “active”, so the record stays truthful."
      },
      {
        "title": "A note on privacy",
        "text": "Software like this can collect app names, addresses and screenshots. Staff should know what is recorded and why, and employers should check the law where they operate. Screenshots already waiting to sync can still upload after Privacy Mode is switched on."
      }
    ],
    "faq": [
      {
        "question": "Can attendance software work without internet?",
        "answer": "Yes, if it stores events on the device first and sends them later. The important part is confirming receipt before deleting the local copy."
      },
      {
        "question": "Why Tauri and not Electron?",
        "answer": "Tauri uses the system’s own web view, so the app is smaller. It also lets the core be written in Rust."
      }
    ]
  },
  {
    "slug": "pics-fee-manager",
    "client": "PICS Fee Desk",
    "type": "Desktop",
    "field": "Education",
    "role": "Desktop app and API development",
    "stack": "Python, PySide6, FastAPI, SQLite",
    "service": "application-development",
    "liveUrl": "",
    "keyword": "college fee management system",
    "seoTitle": "College Fee Management System: PICS Fee Desk Case Study",
    "description": "A Windows fee management system for a college: cash receipts, printed vouchers and a daily count that must match before fees are marked paid.",
    "h1": "A college fee desk where the cash has to match",
    "summary": "PICS Fee Desk is a pair of Windows apps for a college: one for the clerk who takes the money and one for the principal who counts it. Fees are marked paid only when both figures agree.",
    "alt": "College fee counter with a cash drawer, voucher printer and fee records on screen",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Where fees are paid in cash, there is a gap between “the clerk took it” and “the college has it”. If the register treats both as paid, a mistake stays hidden until the end of term. If a voucher is wrong, nobody is sure how to undo it."
      },
      {
        "title": "What it had to do",
        "text": "Record every receipt at once, print a voucher for the family and still hold the payment as unconfirmed until someone else has counted the drawer. It also had to run on the college’s own network, without a monthly fee or a dependable internet connection."
      },
      {
        "title": "What I built",
        "features": [
          "A clerk app for finding a student, taking cash and printing a voucher.",
          "A principal app for sessions, classes, fee packages, approvals and reports.",
          "A “waiting” state for money received but not yet counted, shown separately from paid fees everywhere.",
          "A printed handover sheet when the clerk submits the drawer.",
          "An independent count by the principal, which has to match to the paisa.",
          "A way to send one voucher back for correction without holding up the rest."
        ]
      },
      {
        "title": "A day at the desk",
        "steps": [
          "The clerk takes cash and prints a voucher",
          "The payment waits while the money is in the drawer",
          "The clerk hands over the drawer with a printed sheet",
          "The principal counts, the figures match and the fees are marked paid"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "A waiting payment still reduces what the clerk can collect again, so a family is not charged twice. The approval, the log entry and the queued text message are saved in one step. The principal’s computer holds the database, and the clerk’s app connects over the college network after checking it has reached the right machine."
      },
      {
        "title": "Where it stands",
        "text": "Both apps can be packaged for Windows. Text messages go to a test log until the college connects an SMS provider."
      }
    ],
    "faq": [
      {
        "question": "Can a fee system work without the internet?",
        "answer": "Yes. This one runs on the college’s local network. Only text messages need an outside connection."
      },
      {
        "question": "Why two apps and not one with two logins?",
        "answer": "Each person sees only their own job, which makes training shorter and mistakes rarer. Both use the same data."
      }
    ]
  },
  {
    "slug": "aegisguard",
    "client": "AegisGuard",
    "type": "Mobile",
    "field": "Android security",
    "role": "Android development",
    "stack": "Kotlin, Jetpack Compose, Firebase, Cloud Firestore",
    "service": "application-development",
    "liveUrl": "",
    "keyword": "jetpack compose firebase example",
    "seoTitle": "Jetpack Compose and Firebase Example: AegisGuard App",
    "description": "An Android prototype in Kotlin that reviews installed apps, locks with a fingerprint and keeps an honest location history. What was built and what was learned.",
    "h1": "An Android app that says how sure it is",
    "summary": "AegisGuard is a native Android prototype that brings app checks, a fingerprint lock and location history into one place. Its main idea is honesty: every location says where it came from and how accurate it is.",
    "alt": "Phone showing a map pin with its accuracy and a fingerprint lock, on a wet table at night",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Security apps like to show a confident dot on a map. In practice a phone’s location may be exact, estimated or an hour old. An app that hides the difference can send someone to the wrong place."
      },
      {
        "title": "What it had to do",
        "text": "Ask for sensitive permissions without overwhelming people at first launch. Keep working when nobody is signed in. Keep each device’s history separate, and make sure old entries cannot be quietly changed."
      },
      {
        "title": "What I built",
        "features": [
          "A dashboard in Jetpack Compose with separate screens for app checks, devices and sign-in.",
          "A biometric lock using Android’s own prompt.",
          "Location points saved with their source, accuracy and time.",
          "A copy on the phone first and the cloud second, so capture works without an account.",
          "Firestore rules that let owners add and delete their history but not edit it."
        ]
      },
      {
        "title": "How a location is saved",
        "steps": [
          "Android reports a position",
          "The app records its source and accuracy",
          "It is stored on the phone",
          "If you are signed in, a copy goes to your own cloud history"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "Permission requests appear one at a time, and the fingerprint prompt waits until they have finished, because Android handles overlapping dialogs badly. Slow checks run in the background so the screen stays responsive."
      },
      {
        "title": "What it does not do",
        "text": "This is a prototype. Location is recorded while the app is open, not continuously in the background. Older capture paths still use estimated accuracy. Sync between devices has not been fully tested, and it should not be relied on for personal safety."
      }
    ],
    "faq": [
      {
        "question": "Is Jetpack Compose ready for real apps?",
        "answer": "Yes. It is Google’s recommended way to build Android screens, and it works alongside older views."
      },
      {
        "question": "Can Firestore stop users editing old records?",
        "answer": "Yes. Security rules can allow creating and deleting while refusing updates, which is how the history is protected here."
      }
    ]
  },
  {
    "slug": "inventory-seo-extension",
    "client": "LinkScout",
    "type": "Browser extension",
    "field": "Dealership SEO",
    "role": "Extension and server development",
    "stack": "React, Node.js, Express, Socket.IO, Manifest V3",
    "service": "application-development",
    "liveUrl": "",
    "keyword": "chrome extension case study",
    "seoTitle": "Chrome Extension Case Study: LinkScout for Dealer SEO",
    "description": "A Chrome side panel that finds, groups and exports a car dealership’s inventory links for SEO review. Built with React, Node.js and Manifest V3.",
    "h1": "A Chrome extension that maps a dealership’s website",
    "summary": "LinkScout sits beside a dealership website and sorts its links into vehicles, listings and other pages, then exports them to a spreadsheet. It replaces copying addresses by hand.",
    "alt": "Laptop in a car showroom with a side panel listing the links it found",
    "size": [
      1536,
      1024
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Before you can review a dealership’s SEO, you need to know which pages it has. Dealer sites run on several platforms, each with its own addresses and layout, and stock changes all the time. Gathering that list by hand is slow and hard to repeat."
      },
      {
        "title": "What it had to do",
        "text": "Work on whatever page the reviewer has open. Recognise vehicle pages on different platforms. Handle a small check and a long crawl without freezing the browser. Hand over the result in a form other people can use."
      },
      {
        "title": "What I built",
        "features": [
          "A side panel that stays open while you move around the site.",
          "Links grouped by type: vehicle pages, listing pages and the rest.",
          "A parser for each supported dealer platform, all producing the same kind of result.",
          "A server that runs longer jobs and reports progress live.",
          "Pause, resume and clear controls.",
          "Export to a workbook that keeps the groups."
        ]
      },
      {
        "title": "How a review runs",
        "steps": [
          "Open the dealership’s site and the side panel",
          "Scan the page, or start a longer crawl",
          "Watch the groups fill in",
          "Export the workbook"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "Each platform’s quirks stay inside its own parser. When a dealer platform changes its layout, one file changes and the panel and export carry on as before. Long jobs run on the server, because a browser tab may be closed at any moment."
      },
      {
        "title": "Using it responsibly",
        "text": "A crawler should respect a site’s rules and avoid heavy traffic. LinkScout is meant for sites you manage or have permission to review. The picture shows sample data."
      }
    ],
    "faq": [
      {
        "question": "What is Manifest V3?",
        "answer": "The current rule set for Chrome extensions. It limits background activity, so long jobs are better run on a server."
      },
      {
        "question": "Can a Chrome extension export to Excel?",
        "answer": "Yes. It can create a workbook itself or receive one from a server."
      }
    ]
  },
  {
    "slug": "pet-authority",
    "client": "Pet Safety Hub",
    "type": "Content site",
    "field": "Pet care",
    "role": "Website development and SEO",
    "stack": "Next.js, React, TypeScript, Tailwind CSS",
    "service": "saas-development",
    "liveUrl": "https://petsafetyhub.com/",
    "keyword": "next.js seo case study",
    "seoTitle": "Next.js SEO Case Study: Structuring Pet Safety Hub",
    "description": "How a Next.js pet care site keeps hundreds of possible pages tidy: shared templates, one address per topic and rules for what Google should index.",
    "h1": "A pet care library that knows what to publish",
    "summary": "Pet Safety Hub answers worried questions about food, symptoms and care. I built the content structure, page templates, tools and the rules that decide which pages are ready for Google.",
    "alt": "Golden retriever eyeing a bowl of grapes while a tabby cat looks on",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Pet owners ask thousands of specific questions. A site that creates a page for each one soon fills with thin, overlapping pages: grapes for dogs, grapes for puppies, can dogs have grapes. Readers get repetition and search engines get confused."
      },
      {
        "title": "What it had to do",
        "text": "Let the library grow without a new design each time. Keep one good page per topic. Hold back pages that are not finished. Connect guides to useful tools without letting outside services run up a bill."
      },
      {
        "title": "What I built",
        "features": [
          "Guide content held as structured data and shown through shared templates.",
          "One address for each food topic, with a section for each animal. Older addresses redirect to it.",
          "Titles, descriptions, canonical addresses, structured data and the sitemap, all made from the same source.",
          "Indexing rules that read a guide’s status, so unfinished entries are kept out of the sitemap.",
          "An assistant and a vet finder, each with its own usage limit."
        ]
      },
      {
        "title": "How a page earns its place",
        "steps": [
          "A topic is added to the data",
          "It gets a page, but is not offered to Google yet",
          "The full guide is written",
          "Its status changes, and the sitemap and metadata follow"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "The sitemap is a list of pages worth visiting, not every page that exists. Combining close variants gives one strong answer in place of several weak ones. Making metadata from the same data as the page means the two cannot drift apart."
      },
      {
        "title": "A word of care",
        "text": "Articles about animal health should be checked by someone qualified and should say when to call a vet. Structure helps people find an answer. It does not make the answer right."
      }
    ],
    "faq": [
      {
        "question": "Is Next.js good for SEO?",
        "answer": "Yes. It can send finished HTML to search engines and lets you control titles, canonicals and sitemaps in code. Good content still does the work."
      },
      {
        "question": "Should every page be in the sitemap?",
        "answer": "No. Include pages you want found, and leave out unfinished, duplicate or private ones."
      }
    ]
  },
  {
    "slug": "quick-recipes",
    "client": "Quick Recipes",
    "type": "Content site",
    "field": "Food",
    "role": "Content structure and SEO",
    "stack": "Content architecture, on-page SEO",
    "service": "saas-development",
    "liveUrl": "https://quickreceipes.online/",
    "keyword": "recipe website structure",
    "seoTitle": "Recipe Website Structure: Quick Recipes Case Study",
    "description": "How a recipe site for busy cooks is organised by equipment, time and dish, so visitors reach a recipe that fits tonight in a couple of taps.",
    "h1": "A recipe site arranged around a tired Tuesday",
    "summary": "Quick Recipes is for people who have half an hour and whatever is in the cupboard. I worked on how the recipes are grouped, labelled and found.",
    "alt": "Sheet pan chicken with tomatoes, lemon and green beans, fresh from the oven",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "Recipe sites often sort by cuisine or course. At six in the evening people think in other terms: I have an air fryer, I have twenty-five minutes, I have pasta. If the site does not speak that language, they go back to the search results."
      },
      {
        "title": "What it had to do",
        "text": "Offer a way in for each of those thoughts, show whether a recipe fits tonight before it is opened, and leave room for the library to grow without every list becoming endless."
      },
      {
        "title": "What I worked on",
        "features": [
          "Categories by method and meal: slow cooker, Instant Pot, air fryer, sheet pan, pasta and soup.",
          "Featured dishes on the homepage for people with no plan.",
          "Preparation and cooking times up front.",
          "US cups and Fahrenheit stated clearly, so nobody has to guess.",
          "Link text that describes the recipe, useful to readers and search engines alike.",
          "A separate door for meal planning."
        ]
      },
      {
        "title": "How dinner gets chosen",
        "steps": [
          "Start from the equipment, the time or the dish",
          "Scan times without opening each recipe",
          "Open the one that fits",
          "Or use the meal planner for the week"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "A category exists only when enough recipes belong in it, because an almost empty page helps nobody. Each category is named the way people say it out loud. Time comes before the photo’s charm, since time is what rules a recipe out."
      },
      {
        "title": "What comes next",
        "text": "The next gains are recipe structured data on every recipe, clearer measurements for readers outside the US, and links between recipes that share ingredients."
      }
    ],
    "faq": [
      {
        "question": "How should I organise a recipe website?",
        "answer": "Start with the two or three ways your readers decide, such as equipment, time and main ingredient. Add categories only when you can fill them."
      },
      {
        "question": "Do recipe sites need structured data?",
        "answer": "It is well worth adding. Recipe markup tells Google the time, ingredients and ratings, which can appear in results."
      }
    ]
  },
  {
    "slug": "tenantclaim",
    "client": "TenantClaim",
    "type": "Content site",
    "field": "Renters’ rights",
    "role": "Website development and SEO",
    "stack": "Next.js, React, TypeScript",
    "service": "saas-development",
    "liveUrl": "https://tenantclaim.org/",
    "keyword": "calculator website seo",
    "seoTitle": "Calculator Website SEO Case Study: TenantClaim, Next.js",
    "description": "How a free US security deposit calculator is supported by state pages, court guides and articles, each matched to a different question renters ask.",
    "h1": "A deposit calculator with a library behind it",
    "summary": "TenantClaim helps US renters work out what they may be owed when a landlord keeps a deposit. I built the calculator, the page templates, the technical SEO and the advertising layout.",
    "alt": "Keys, a letter and a calculator on the windowsill of an empty apartment",
    "size": [
      1270,
      846
    ],
    "sections": [
      {
        "title": "The problem",
        "text": "A renter who has lost a deposit has a chain of questions. How much? By when, in my state? What do I send? What if they ignore it? A calculator answers the first and leaves the rest. A pile of articles answers the rest and buries the first."
      },
      {
        "title": "What it had to do",
        "text": "Put the calculator first. Give each later question a page of its own. Keep state information in one place, so a correction appears everywhere. Carry advertising without making a stressed reader feel tricked."
      },
      {
        "title": "What I built",
        "features": [
          "A calculator that begins with the renter’s state.",
          "State pages for the rules that differ across the country.",
          "Small claims court guides, for when a letter does not work.",
          "Articles on common arguments, such as wear and tear, painting and carpet.",
          "A template for each kind of page, with its own title, description and links.",
          "Advertising spaces that are labelled and kept apart from the tool."
        ]
      },
      {
        "title": "How a renter moves through",
        "steps": [
          "Enter the state and the deposit",
          "See the estimate and the deadline",
          "Read the rule behind it",
          "Move on to a letter or a court guide"
        ]
      },
      {
        "title": "Decisions worth explaining",
        "text": "A tool gives people a reason to visit and to link, which articles alone struggle to do. State data feeds the page, its metadata and its structured data, so they agree. Ads are marked as ads, because one misleading button would undo the trust that the rest of the site earns."
      },
      {
        "title": "A word of care",
        "text": "This is legal information, not legal advice. Rules change, so each state page should show when it was last checked and link to the official source."
      }
    ],
    "faq": [
      {
        "question": "Do calculators help SEO?",
        "answer": "They can. A useful tool earns visits and links. It still needs text around it so that search engines and readers understand what it does."
      },
      {
        "question": "Should each US state have its own page?",
        "answer": "Yes, where the rules really differ. If only the state’s name changes, one page is better."
      }
    ]
  }
];

export const caseStudy = slug => caseStudies.find(entry => entry.slug === slug);
