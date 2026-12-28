import {
  useState,
  useEffect,
  useCallback,
  useContext,
  useRef,
  createContext,
} from "react";

import {
  Routes,
  Route,
  Link,
  NavLink,
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";

import {
  useAuth,
  useUser,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/react";

import {
  Search,
  Heart,
  ShoppingCart,
  MessageCircle,
  Package,
  Store,
  Recycle,
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  Truck,
  Star,
  ImageIcon,
  Trash2,
  Plus,
  Minus,
  Send,
  RefreshCw,
  LayoutDashboard,
  MapPin,
  Smartphone,
  Shirt,
  Armchair,
  BookOpen,
} from "lucide-react";

import Pusher from "pusher-js";

import {
  API,
  apiRequest,
  dataOf,
  rowsOf,
  idOf,
  money,
  productQuery,
  uploadProductImage,
} from "./api.js";

// ========================================
// GLOBAL CONTEXT
// ========================================

const AppContext = createContext(null);

const useApp = () => useContext(AppContext);

function AppProvider({ children }) {
  const {
    getToken,
    isLoaded,
    isSignedIn,
    userId,
  } = useAuth();

  const [profile, setProfile] = useState(null);
  const [syncError, setSyncError] = useState("");
  const [toast, setToast] = useState("");

  const toastTimer = useRef(null);

  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast(message);

    toastTimer.current = setTimeout(
      () => setToast(""),
      4000
    );
  }, []);

  const request = useCallback(
    async (
      path,
      {
        publicRequest = false,
        ...options
      } = {}
    ) => {
      const token = publicRequest
        ? null
        : await getToken();

      if (!publicRequest && !token) {
        throw new Error(
          "Please sign in to continue"
        );
      }

      return apiRequest(path, {
        ...options,
        token,
      });
    },
    [getToken]
  );

  const syncUser = useCallback(async () => {
    setSyncError("");

    try {
      const result = await request(
        API.sync,
        { method: "POST" }
      );

      const data = dataOf(result);

      setProfile(data.user || data);
    } catch (error) {
      setSyncError(error.message);
    }
  }, [request]);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      syncUser();
    } else {
      setProfile(null);
      setSyncError("");
    }
  }, [
    isLoaded,
    isSignedIn,
    userId,
    syncUser,
  ]);

  return (
    <AppContext.Provider
      value={{
        request,
        profile,
        isSignedIn,
        isLoaded,
        notify,
        syncUser,
      }}
    >
      {syncError && isSignedIn && (
        <div className="error-banner">
          Account synchronization failed:
          {" "}{syncError}

          <button onClick={syncUser}>
            Retry
          </button>
        </div>
      )}

      {children}

      {toast && (
        <div className="toast" role="status">
          {toast}

          <button
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            <X size={18} />
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}

// ========================================
// DATA HOOK
// ========================================

function useQuery(path, publicRequest = false) {
  const { request } = useApp();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback(
    () => setVersion((v) => v + 1),
    []
  );

  useEffect(() => {
    if (!path) {
      setResult(null);
      setLoading(false);
      return;
    }

    const controller =
      new AbortController();

    setLoading(true);
    setError("");

    request(path, {
      publicRequest,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult(data);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    request,
    path,
    publicRequest,
    version,
  ]);

  return {
    result,
    loading,
    error,
    reload,
  };
}

// ========================================
// COMMON COMPONENTS
// ========================================

function Loading() {
  return (
    <div className="empty">
      <RefreshCw className="animate-spin" />
      Loading...
    </div>
  );
}

function ErrorMessage({ error }) {
  return error
    ? <div className="error-banner">{error}</div>
    : null;
}

function Empty({ text = "Nothing to display." }) {
  return <div className="empty">{text}</div>;
}

function Heading({ title, subtitle, children }) {
  return (
    <div className="section-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      {children}
    </div>
  );
}

function ProductImage({ product, className = "" }) {
  return product?.images?.[0]?.url ? (
    <img
      src={product.images[0].url}
      alt={product.name || "Product"}
      loading="lazy"
      className={`product-image ${className}`}
    />
  ) : (
    <div className={`image-placeholder ${className}`}>
      <ImageIcon size={36} />
    </div>
  );
}

function Protected({ children, admin = false }) {
  const {
    isLoaded,
    isSignedIn,
    profile,
  } = useApp();

  if (!isLoaded) return <Loading />;

  if (!isSignedIn) {
    return (
      <div className="empty">
        <ShieldCheck size={40} />
        <h2>Sign in to continue</h2>

        <SignInButton mode="modal">
          <button className="btn">
            Sign in
          </button>
        </SignInButton>
      </div>
    );
  }

  if (
    admin &&
    !profile?.roles?.includes("admin")
  ) {
    return (
      <Empty text="Admin access required." />
    );
  }

  return children;
}

// ========================================
// NAVIGATION BAR
// ========================================

function Navbar() {
  const {
    isSignedIn,
    profile,
  } = useApp();

  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();

    navigate(
      `/shop?search=${encodeURIComponent(search)}`
    );

    setMobile(false);
  }

  return (
    <header className="header">
      <div className="nav-container">
        <Link to="/" className="logo">
          <Recycle size={29} />
          ReCart
        </Link>

        <form
          onSubmit={handleSearch}
          className="search-bar"
        >
          <Search size={19} />

          <input
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            placeholder="Search products..."
            aria-label="Search products"
          />

          <button aria-label="Submit search">
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="nav-actions">
          <Link to="/wishlist" title="Wishlist">
            <Heart size={22} />
          </Link>

          <Link to="/cart" title="Cart">
            <ShoppingCart size={22} />
          </Link>

          <Link to="/chat" title="Messages">
            <MessageCircle size={22} />
          </Link>

          {isSignedIn ? (
            <UserButton />
          ) : (
            <SignInButton mode="modal">
              <button className="btn btn-small">
                Sign in
              </button>
            </SignInButton>
          )}

          <button
            className="mobile-toggle"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle navigation"
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      <nav
        className={`nav-links ${
          mobile ? "nav-open" : ""
        }`}
        onClick={() => setMobile(false)}
      >
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/shop">All products</NavLink>
        <Link to="/shop?type=new">New products</Link>
        <Link to="/shop?type=used">Pre-owned</Link>
        <NavLink to="/offers">Offers</NavLink>
        <NavLink to="/orders">My orders</NavLink>
        <NavLink to="/account">Account</NavLink>
        <NavLink to="/seller">
          <Store size={17} />
          Sell on ReCart
        </NavLink>

        {profile?.roles?.includes("admin") && (
          <NavLink to="/admin">Admin</NavLink>
        )}
      </nav>
    </header>
  );
}

// ========================================
// PRODUCT CARD
// ========================================

function ProductCard({ product }) {
  const {
    request,
    isSignedIn,
    notify,
  } = useApp();

  async function addWishlist() {
    if (!isSignedIn) {
      return notify("Please sign in first");
    }

    try {
      await request(API.wishlistItems, {
        method: "POST",
        body: { productId: product._id },
      });

      notify("Added to wishlist");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/product/${product._id}`}>
          <ProductImage product={product} />
        </Link>

        <span className={`tag ${product.type}`}>
          {product.type === "used"
            ? "Pre-owned"
            : "New"}
        </span>

        <button
          className="favorite-btn"
          onClick={addWishlist}
          aria-label="Add to wishlist"
        >
          <Heart size={19} />
        </button>
      </div>

      <div className="product-info">
        <p className="muted">{product.brand}</p>

        <Link
          className="product-name"
          to={`/product/${product._id}`}
        >
          {product.name}
        </Link>

        <strong className="price">
          {money(product.pricePaise)}
        </strong>

        {product.location && (
          <p className="muted flex items-center gap-1">
            <MapPin size={13} />
            {product.location}
          </p>
        )}

        {product.negotiable && (
          <span className="muted">
            Price negotiable
          </span>
        )}

        {product.stock === 0 && (
          <span className="text-red-600 text-sm">
            Out of stock
          </span>
        )}
      </div>
    </article>
  );
}

// ========================================
// HOME PAGE
// ========================================

function Home() {
  const { result, loading, error } = useQuery(
    "/products?page=1&limit=8",
    true
  );

  const categoriesQuery = useQuery(
    API.categories,
    true
  );

  const products = rowsOf(result, "products");

  const categories = rowsOf(
    categoriesQuery.result,
    "categories"
  );

  const icons = [
    Smartphone,
    Shirt,
    Armchair,
    BookOpen,
    Package,
  ];

  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">
            A SMARTER MARKETPLACE
          </span>

          <h1>
            Buy smarter.
            <br />
            Sell easier.
          </h1>

          <p>
            Discover something new, or give
            pre-loved products a second life.
            Shop and sell in one marketplace.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link to="/shop" className="btn">
              Explore marketplace
              <ArrowRight size={18} />
            </Link>

            <Link
              to="/seller"
              className="btn btn-outline"
            >
              Start selling
            </Link>
          </div>
        </div>

        <div className="hero-visual">
          {products[0] ? (
            <Link
              to={`/product/${products[0]._id}`}
              className="hero-product"
            >
              <ProductImage product={products[0]} />

              <div>
                <strong>{products[0].name}</strong>
                <p>{money(products[0].pricePaise)}</p>
              </div>
            </Link>
          ) : (
            <Recycle size={138} strokeWidth={1} />
          )}
        </div>
      </section>

      <section className="benefits">
        <div><ShieldCheck /> Secure sign-in</div>
        <div><Recycle /> New & pre-owned</div>
        <div><MessageCircle /> Direct seller chat</div>
        <div><Truck /> Cash on delivery</div>
      </section>

      <Heading title="Shop by category" />

      <div className="category-grid">
        {categories.map((category, index) => {
          const Icon = icons[index % icons.length];

          return (
            <Link
              key={category._id}
              to={`/shop?categoryId=${category._id}`}
              className="category-card"
            >
              <Icon size={28} />
              {category.name}
            </Link>
          );
        })}
      </div>

      <ErrorMessage error={categoriesQuery.error} />

      <Heading title="Discover products">
        <Link className="text-link" to="/shop">
          View all <ArrowRight size={16} />
        </Link>
      </Heading>

      <ErrorMessage error={error} />

      {loading ? (
        <Loading />
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
            />
          ))}
        </div>
      )}

      {!loading && !products.length && !error && (
        <Empty text="No products listed yet." />
      )}

      <section className="seller-banner">
        <div>
          <h2>Give unused items a second life.</h2>
          <p>Find buyers and start selling today.</p>
        </div>

        <Link to="/seller" className="btn">
          Create a listing
        </Link>
      </section>
    </>
  );
}

// ========================================
// SHOP PAGE
// ========================================

function Shop() {
  const [params, setParams] = useSearchParams();

  const filters = {
    search: params.get("search") || "",
    type: params.get("type") || "",
    categoryId: params.get("categoryId") || "",
    page: Number(params.get("page") || 1),
  };

  const { result, loading, error } = useQuery(
    productQuery(filters),
    true
  );

  const categories = useQuery(
    API.categories,
    true
  );

  const products = rowsOf(result, "products");

  const pages =
    result?.pagination?.totalPages ||
    dataOf(result)?.pagination?.totalPages ||
    null;

  function changeFilter(key, value) {
    const next = new URLSearchParams(params);

    if (value) next.set(key, value);
    else next.delete(key);

    if (key !== "page") {
      next.set("page", "1");
    }

    setParams(next);
  }

  return (
    <>
      <Heading
        title="Explore marketplace"
        subtitle="Find new and pre-owned products."
      />

      <div className="filter-bar">
        <select
          value={filters.type}
          onChange={(e) =>
            changeFilter("type", e.target.value)
          }
        >
          <option value="">All conditions</option>
          <option value="new">New products</option>
          <option value="used">Pre-owned</option>
        </select>

        <select
          value={filters.categoryId}
          onChange={(e) =>
            changeFilter("categoryId", e.target.value)
          }
        >
          <option value="">All categories</option>

          {rowsOf(
            categories.result,
            "categories"
          ).map((category) => (
            <option
              key={category._id}
              value={category._id}
            >
              {category.name}
            </option>
          ))}
        </select>

        <button
          className="btn btn-outline"
          onClick={() => setParams({})}
        >
          Clear filters
        </button>
      </div>

      {filters.search && (
        <p className="muted mb-4">
          Results for "{filters.search}"
        </p>
      )}

      <ErrorMessage error={error} />

      {loading ? (
        <Loading />
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
            />
          ))}
        </div>
      )}

      {!loading && !products.length && (
        <Empty text="No matching products found." />
      )}

      <div className="pagination">
        <button
          className="btn btn-outline"
          disabled={filters.page <= 1}
          onClick={() =>
            changeFilter("page", filters.page - 1)
          }
        >
          Previous
        </button>

        <span>Page {filters.page}</span>

        <button
          className="btn btn-outline"
          disabled={
            pages
              ? filters.page >= pages
              : products.length < 12
          }
          onClick={() =>
            changeFilter("page", filters.page + 1)
          }
        >
          Next
        </button>
      </div>
    </>
  );
}

// ========================================
// PRODUCT DETAILS AND REVIEWS
// ========================================

function ReviewList({ path }) {
  const [page, setPage] = useState(1);

  const { result, loading, error } = useQuery(
    `${path}?page=${page}&limit=10`,
    true
  );

  const reviews = rowsOf(result, "reviews");
  const stats = result?.statistics;

  return (
    <div className="panel">
      <ErrorMessage error={error} />

      {stats && (
        <div className="rating-summary">
          <strong>{stats.averageRating}/5</strong>

          <span className="stars">
            {"★".repeat(Math.round(stats.averageRating))}
          </span>

          <p>{stats.totalReviews} reviews</p>
        </div>
      )}

      {loading && <Loading />}

      {reviews.map((review) => (
        <div className="review" key={review._id}>
          <div className="flex justify-between gap-3">
            <strong>
              {review.buyerId?.firstName || "Buyer"}
            </strong>

            {review.verifiedPurchase && (
              <span className="status">
                Verified purchase
              </span>
            )}
          </div>

          <div className="stars">
            {"★".repeat(review.rating)}
            {"☆".repeat(5 - review.rating)}
          </div>

          <strong>{review.title}</strong>
          <p>{review.comment}</p>
        </div>
      ))}

      {!loading && reviews.length === 0 && (
        <Empty text="No reviews yet." />
      )}

      {result?.pagination?.totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>

          {page}

          <button
            disabled={
              page >= result.pagination.totalPages
            }
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    request,
    isSignedIn,
    notify,
  } = useApp();

  const { result, loading, error } = useQuery(
    API.product(id),
    true
  );

  const data = dataOf(result);

  const product = data.product || data;

  const [quantity, setQuantity] = useState(1);
  const [offer, setOffer] = useState("");
  const [imageIndex, setImageIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  async function action(type) {
    if (!isSignedIn) {
      return notify("Please sign in first");
    }

    setBusy(true);

    try {
      if (type === "cart") {
        await request(API.cartItems, {
          method: "POST",
          body: { productId: id, quantity },
        });

        notify("Added to cart");
      }

      if (type === "wishlist") {
        await request(API.wishlistItems, {
          method: "POST",
          body: { productId: id },
        });

        notify("Saved to wishlist");
      }

      if (type === "chat") {
        const conversation = dataOf(
          await request(API.conversations, {
            method: "POST",
            body: { productId: id },
          })
        );

        navigate(
          `/chat?id=${idOf(conversation)}`
        );
      }

      if (type === "offer") {
        const amountPaise =
          Math.round(Number(offer) * 100);

        if (
          !Number.isSafeInteger(amountPaise) ||
          amountPaise <= 0
        ) {
          throw new Error("Enter a valid offer");
        }

        await request(API.offers, {
          method: "POST",
          body: {
            productId: id,
            amountPaise,
          },
        });

        setOffer("");
        notify("Offer submitted");
      }
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} />;
  if (!product._id) return <Empty />;

  return (
    <>
      <Link to="/shop" className="text-link">
        ← Back to marketplace
      </Link>

      <div className="detail-grid mt-6">
        <div>
          {product.images?.[imageIndex]?.url ? (
            <img
              className="detail-image"
              src={product.images[imageIndex].url}
              alt={product.name}
            />
          ) : (
            <ProductImage product={product} />
          )}

          <div className="thumbnail-list">
            {product.images?.map((image, index) => (
              <button
                key={image.publicId || index}
                onClick={() => setImageIndex(index)}
                className={
                  index === imageIndex ? "selected" : ""
                }
              >
                <img src={image.url} alt={`View ${index + 1}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="product-detail">
          <span className={`tag-inline ${product.type}`}>
            {product.type === "used"
              ? "Pre-owned"
              : "New"}
          </span>

          <h1>{product.name}</h1>

          <p className="muted">
            {product.brand} · {product.condition}
          </p>

          <strong className="detail-price">
            {money(product.pricePaise)}
          </strong>

          <p>{product.description}</p>

          {product.location && (
            <p className="flex items-center gap-2">
              <MapPin size={17} /> {product.location}
            </p>
          )}

          <p className="muted">
            {product.stock > 0
              ? `${product.stock} available`
              : "Out of stock"}
          </p>

          {product.stock > 0 && (
            <div className="quantity">
              <button
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                <Minus size={16} />
              </button>

              {quantity}

              <button
                disabled={quantity >= product.stock}
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              className="btn"
              disabled={busy || !product.stock}
              onClick={() => action("cart")}
            >
              <ShoppingCart size={18} />
              Add to cart
            </button>

            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => action("wishlist")}
            >
              <Heart size={18} />
              Wishlist
            </button>

            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => action("chat")}
            >
              <MessageCircle size={18} />
              Chat with seller
            </button>
          </div>

          {product.type === "used" &&
            product.negotiable && (
              <form
                className="panel"
                onSubmit={(e) => {
                  e.preventDefault();
                  action("offer");
                }}
              >
                <h3>Negotiate price</h3>

                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="Your offer in ₹"
                  value={offer}
                  onChange={(e) => setOffer(e.target.value)}
                />

                <button className="btn" disabled={busy}>
                  Submit offer
                </button>
              </form>
            )}
        </div>
      </div>

      <Heading title="Product reviews" />
      <ReviewList path={API.productReviews(id)} />

      {idOf(product.sellerId) && (
        <>
          <Heading title="Seller reviews" />

          <ReviewList
            path={API.sellerReviews(
              idOf(product.sellerId)
            )}
          />
        </>
      )}
    </>
  );
}

// ========================================
// CART
// ========================================

function Cart() {
  const { request, notify } = useApp();

  const query = useQuery(API.cart);

  const data = dataOf(query.result);

  const items =
    data.cart?.items ||
    data.items ||
    [];

  const total = items.reduce(
    (sum, item) =>
      sum + (
        item.subtotalPaise ??
        (
          item.unitPricePaise ??
          item.product?.pricePaise ??
          0
        ) * item.quantity
      ),
    0
  );

  async function modify(item, quantity) {
    const id = idOf(
      item.productId || item.product
    );

    try {
      await request(
        API.cartItem(id),

        quantity === 0
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              body: { quantity },
            }
      );

      query.reload();
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="Shopping cart" />

      <ErrorMessage error={query.error} />

      {query.loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty text="Your cart is empty." />
      ) : (
        <div className="two-columns">
          <div className="panel">
            {items.map((item) => {
              const product =
                item.product || item.productId;

              return (
                <div
                  className="cart-row"
                  key={idOf(product)}
                >
                  <ProductImage product={product} />

                  <div className="flex-1">
                    <Link to={`/product/${idOf(product)}`}>
                      <strong>{product.name}</strong>
                    </Link>

                    <p>
                      {money(
                        item.unitPricePaise ??
                        product.pricePaise
                      )}
                    </p>

                    {item.available === false && (
                      <p className="text-red-600">
                        Currently unavailable
                      </p>
                    )}

                    <div className="quantity">
                      <button
                        onClick={() =>
                          modify(
                            item,
                            item.quantity - 1
                          )
                        }
                        disabled={item.quantity <= 1}
                      >
                        <Minus size={15} />
                      </button>

                      {item.quantity}

                      <button
                        onClick={() =>
                          modify(
                            item,
                            item.quantity + 1
                          )
                        }
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <button
                    className="icon-btn text-red-600"
                    onClick={() => modify(item, 0)}
                    aria-label="Remove product"
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="panel summary">
            <h2>Order summary</h2>

            <p>Total products: {items.length}</p>

            <div className="summary-total">
              Total <strong>{money(total)}</strong>
            </div>

            <Link to="/checkout" className="btn">
              Proceed to checkout
            </Link>

            <p className="muted">
              Final prices verified at checkout.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

// ========================================
// WISHLIST
// ========================================

function Wishlist() {
  const { request, notify } = useApp();

  const query = useQuery(API.wishlist);

  const data = dataOf(query.result);

  const products = Array.isArray(data)
    ? data
    : data.products ||
      data.items ||
      data.wishlist?.products ||
      data.productIds ||
      [];

  async function remove(id) {
    try {
      await request(API.wishlistItem(id), {
        method: "DELETE",
      });

      query.reload();
      notify("Removed from wishlist");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="My wishlist" />

      <ErrorMessage error={query.error} />

      {query.loading ? (
        <Loading />
      ) : products.length === 0 ? (
        <Empty text="Your wishlist is empty." />
      ) : (
        <div className="product-grid">
          {products.map((item) => {
            const product =
              item.product ||
              item.productId ||
              item;

            return (
              <div key={idOf(product)}>
                {typeof product === "object" ? (
                  <ProductCard product={product} />
                ) : (
                  <Link to={`/product/${product}`}>
                    View saved product
                  </Link>
                )}

                <button
                  className="btn btn-outline w-full mt-2"
                  onClick={() => remove(idOf(product))}
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ========================================
// ADDRESS MANAGEMENT
// ========================================

const addressDefaults = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
};

function AddressManager({ onSelect, selected }) {
  const { request, notify } = useApp();

  const query = useQuery(API.addresses);

  const addresses = rowsOf(
    query.result,
    "addresses"
  );

  const [form, setForm] = useState(addressDefaults);
  const [editId, setEditId] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function editAddress(address) {
    setForm(
      Object.fromEntries(
        Object.keys(addressDefaults).map((key) => [
          key,
          address[key] ?? addressDefaults[key],
        ])
      )
    );

    setEditId(address._id);
    setOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);

    try {
      await request(
        editId
          ? API.address(editId)
          : API.addresses,

        {
          method: editId ? "PATCH" : "POST",
          body: form,
        }
      );

      setForm(addressDefaults);
      setEditId("");
      setOpen(false);
      query.reload();
      notify("Address saved");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this address?")) {
      return;
    }

    try {
      await request(API.address(id), {
        method: "DELETE",
      });

      if (selected === id) onSelect?.("");

      query.reload();
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <div className="panel">
      <h2>Delivery addresses</h2>

      <ErrorMessage error={query.error} />

      {query.loading && <Loading />}

      {addresses.map((address) => (
        <div
          className="address-card"
          key={address._id}
        >
          {onSelect && (
            <input
              type="radio"
              name="address"
              checked={selected === address._id}
              onChange={() => onSelect(address._id)}
              aria-label="Select address"
            />
          )}

          <div className="flex-1">
            <strong>{address.fullName || address.name}</strong>

            <p>{address.addressLine1}</p>

            <p>
              {address.city}, {address.state}
              {" "}{address.postalCode}
            </p>

            <p>{address.phone}</p>
          </div>

          <button
            className="text-link"
            onClick={() => editAddress(address)}
          >
            Edit
          </button>

          <button
            className="icon-btn"
            onClick={() => remove(address._id)}
            aria-label="Delete address"
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}

      <button
        className="btn btn-outline"
        onClick={() => {
          setOpen(!open);
          setEditId("");
          setForm(addressDefaults);
        }}
      >
        <Plus size={17} /> Add address
      </button>

      {open && (
        <form className="form-grid" onSubmit={save}>
          {Object.keys(addressDefaults).map((key) => (
            <label key={key}>
              {key.replace(/([A-Z])/g, " $1")}

              <input
                required={key !== "addressLine2"}
                value={form[key]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [key]: e.target.value,
                  })
                }
              />
            </label>
          ))}

          <button className="btn" disabled={busy}>
            {editId ? "Update address" : "Save address"}
          </button>
        </form>
      )}
    </div>
  );
}

// ========================================
// CHECKOUT - CASH ON DELIVERY
// ========================================

function Checkout() {
  const { request, notify } = useApp();

  const navigate = useNavigate();

  const cart = useQuery(API.cart);

  const data = dataOf(cart.result);

  const items =
    data.cart?.items ||
    data.items ||
    [];

  const [addressId, setAddressId] = useState("");
  const [sellerId, setSellerId] = useState("");
  const [busy, setBusy] = useState(false);

  const attempt = useRef({
    fingerprint: "",
    key: "",
  });

  const sellers = [
    ...new Set(
      items.map((item) =>
        idOf(item.product?.sellerId)
      ).filter(Boolean)
    ),
  ];

  const chosenSeller =
    sellerId || sellers[0] || "";

  const selectedItems = items.filter(
    (item) =>
      idOf(item.product?.sellerId) === chosenSeller
  );

  const total = selectedItems.reduce(
    (sum, item) =>
      sum +
      item.quantity *
      (
        item.unitPricePaise ??
        item.product?.pricePaise ??
        0
      ),
    0
  );

  async function checkout() {
    if (!addressId || !selectedItems.length) {
      return notify(
        "Select a delivery address and products"
      );
    }

    if (
      selectedItems.some(
        (item) => item.available === false
      )
    ) {
      return notify(
        "Some products are unavailable. Refresh your cart."
      );
    }

    const payload = {
      addressId,
      paymentMethod: "cod",

      items: selectedItems.map((item) => ({
        productId: idOf(
          item.productId || item.product
        ),

        quantity: item.quantity,

        expectedPricePaise:
          item.unitPricePaise ??
          item.product.pricePaise,

        ...(item.offerId
          ? { offerId: idOf(item.offerId) }
          : {}),
      })),
    };

    const fingerprint = JSON.stringify(payload);

    if (
      attempt.current.fingerprint !== fingerprint
    ) {
      attempt.current = {
        fingerprint,
        key: crypto.randomUUID(),
      };
    }

    setBusy(true);

    try {
      await request(API.checkout, {
        method: "POST",

        body: {
          ...payload,
          idempotencyKey: attempt.current.key,
        },
      });

      notify("Order placed successfully");

      navigate("/orders");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title="Checkout" />

      <ErrorMessage error={cart.error} />

      <div className="two-columns">
        <AddressManager
          selected={addressId}
          onSelect={setAddressId}
        />

        <div className="panel summary">
          <h2>Your order</h2>

          {cart.loading && <Loading />}

          {sellers.length > 1 && (
            <label>
              Purchase from one seller at a time

              <select
                value={chosenSeller}
                onChange={(e) =>
                  setSellerId(e.target.value)
                }
              >
                {sellers.map((id, index) => (
                  <option key={id} value={id}>
                    Seller {index + 1}
                  </option>
                ))}
              </select>
            </label>
          )}

          {selectedItems.map((item) => (
            <div
              className="flex justify-between gap-2"
              key={idOf(item.product)}
            >
              <span>
                {item.product?.name}
                {" × "}{item.quantity}
              </span>

              <strong>
                {money(
                  item.quantity *
                  (
                    item.unitPricePaise ??
                    item.product?.pricePaise
                  )
                )}
              </strong>
            </div>
          ))}

          <label>Payment method</label>

          <div className="address-card">
            <Truck size={22} />
            Cash on delivery
          </div>

          <div className="summary-total">
            Total <strong>{money(total)}</strong>
          </div>

          <button
            className="btn"
            disabled={busy || !selectedItems.length}
            onClick={checkout}
          >
            {busy ? "Placing order..." : "Place order"}
          </button>
        </div>
      </div>
    </>
  );
}

// ========================================
// ORDERS AND WRITE REVIEW
// ========================================

function ReviewForm({ order, product }) {
  const { request, notify } = useApp();

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);

    try {
      await request(API.reviews, {
        method: "POST",

        body: {
          orderId: order._id,

          reviewType: product
            ? "product"
            : "seller",

          ...(product
            ? { productId: idOf(product.productId) }
            : {}),

          rating,
          title,
          comment,
        },
      });

      notify("Review submitted");
      setTitle("");
      setComment("");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <h3>
        Review {product ? product.name : "seller"}
      </h3>

      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`${value} stars`}
            onClick={() => setRating(value)}
          >
            <Star
              className={
                value <= rating
                  ? "fill-amber-400 text-amber-400"
                  : "text-slate-300"
              }
            />
          </button>
        ))}
      </div>

      <input
        value={title}
        placeholder="Review title"
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        required
        minLength={3}
        maxLength={2000}
        value={comment}
        placeholder="Share your experience"
        onChange={(e) => setComment(e.target.value)}
      />

      <button className="btn" disabled={busy}>
        Submit review
      </button>
    </form>
  );
}

function Orders({ seller = false }) {
  const { request, notify } = useApp();

  const query = useQuery(
    seller ? API.sellerOrders : API.orders
  );

  const orders = rowsOf(
    query.result,
    "orders"
  );

  const [reviewOrder, setReviewOrder] = useState("");

  async function orderAction(order, status) {
    try {
      await request(
        seller
          ? API.orderStatus(order._id)
          : API.cancelOrder(order._id),

        {
          method: "PATCH",

          ...(seller
            ? { body: { status } }
            : {}),
        }
      );

      query.reload();
      notify("Order updated");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading
        title={seller ? "Seller orders" : "My orders"}
      />

      <ErrorMessage error={query.error} />

      {query.loading && <Loading />}

      {!query.loading && !orders.length && (
        <Empty text="No orders yet." />
      )}

      {orders.map((order) => {
        const nextStatus = {
          placed: "confirmed",
          confirmed: "shipped",
          shipped: "delivered",
        }[order.status];

        return (
          <div key={order._id} className="panel order-card">
            <div className="flex justify-between gap-3">
              <strong>
                Order #{order._id.slice(-8)}
              </strong>

              <span className="status">
                {order.status}
              </span>
            </div>

            {order.items?.map((item, index) => (
              <div className="flex justify-between" key={index}>
                <span>{item.name} × {item.quantity}</span>

                <strong>{money(item.subtotalPaise)}</strong>
              </div>
            ))}

            <p>Payment: {order.paymentMethod}</p>
            <p>Payment status: {order.paymentStatus}</p>

            <div className="summary-total">
              Total: <strong>{money(order.totalPaise)}</strong>
            </div>

            <div className="flex flex-wrap gap-2">
              {seller && nextStatus && (
                <button
                  className="btn"
                  onClick={() =>
                    orderAction(order, nextStatus)
                  }
                >
                  Mark as {nextStatus}
                </button>
              )}

              {!seller && (
                ["placed", "confirmed"].includes(order.status)
              ) && (
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    if (window.confirm("Cancel this order?")) {
                      orderAction(order, "cancelled");
                    }
                  }}
                >
                  Cancel order
                </button>
              )}

              {!seller && order.status === "delivered" && (
                <button
                  className="btn btn-outline"
                  onClick={() =>
                    setReviewOrder(
                      reviewOrder === order._id
                        ? ""
                        : order._id
                    )
                  }
                >
                  Write reviews
                </button>
              )}
            </div>

            {reviewOrder === order._id && (
              <>
                {order.items?.map((item, index) => (
                  <ReviewForm
                    key={index}
                    order={order}
                    product={item}
                  />
                ))}

                <ReviewForm order={order} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}

// ========================================
// SELLER DASHBOARD
// ========================================

const listingDefaults = {
  name: "",
  description: "",
  brand: "",
  categoryId: "",
  type: "used",
  condition: "good",
  price: "",
  stock: 1,
  location: "",
  negotiable: true,
};

function SellerDashboard() {
  const { request, notify } = useApp();

  const query = useQuery(API.myProducts);

  const categories = useQuery(
    API.categories,
    true
  );

  const products = rowsOf(
    query.result,
    "products"
  );

  const [form, setForm] = useState(listingDefaults);
  const [editId, setEditId] = useState("");
  const [busy, setBusy] = useState(false);

  function update(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,

      ...(key === "type"
        ? value === "new"
          ? { condition: "new", negotiable: false }
          : { condition: "good", stock: 1 }
        : {}),
    }));
  }

  function startEdit(product) {
    setEditId(product._id);

    setForm({
      ...listingDefaults,

      name: product.name,
      description: product.description,
      brand: product.brand || "",
      categoryId: idOf(product.categoryId),
      type: product.type,
      condition: product.condition,
      price: product.pricePaise / 100,
      stock: product.stock,
      location: product.location || "",
      negotiable: product.negotiable,
    });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);

    try {
      const { price, type, ...fields } = form;

      const body = {
        ...fields,

        stock: type === "used"
          ? 1
          : Number(form.stock),

        pricePaise: Math.round(Number(price) * 100),

        ...(!editId
          ? { type, images: [] }
          : {}),
      };

      await request(
        editId
          ? API.product(editId)
          : API.products,

        {
          method: editId ? "PATCH" : "POST",
          body,
        }
      );

      setEditId("");
      setForm(listingDefaults);

      query.reload();

      notify(
        "Listing saved. You can upload images below."
      );
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(product, file) {
    if (!file) return;

    setBusy(true);

    try {
      const image = await uploadProductImage(
        request,
        product._id,
        file
      );

      await request(
        API.product(product._id),

        {
          method: "PATCH",

          body: {
            images: [
              ...(product.images || []),
              image,
            ],
          },
        }
      );

      notify("Product image uploaded");
      query.reload();
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function archive(product) {
    if (!window.confirm("Archive this listing?")) {
      return;
    }

    try {
      await request(
        API.product(product._id),

        {
          method: "PATCH",
          body: { status: "archived" },
        }
      );

      query.reload();
      notify("Listing archived");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="Seller dashboard">
        <Link
          to="/seller/orders"
          className="btn btn-outline"
        >
          Manage orders
        </Link>
      </Heading>

      <form className="panel form-grid" onSubmit={save}>
        <h2 className="col-span-full">
          {editId ? "Edit listing" : "Create a listing"}
        </h2>

        <label>
          Product name
          <input
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </label>

        <label>
          Brand
          <input
            value={form.brand}
            onChange={(e) => update("brand", e.target.value)}
          />
        </label>

        <label>
          Category
          <select
            required
            value={form.categoryId}
            onChange={(e) =>
              update("categoryId", e.target.value)
            }
          >
            <option value="">Select category</option>

            {rowsOf(
              categories.result,
              "categories"
            ).map((category) => (
              <option
                key={category._id}
                value={category._id}
              >
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Product type
          <select
            disabled={Boolean(editId)}
            value={form.type}
            onChange={(e) => update("type", e.target.value)}
          >
            <option value="new">New</option>
            <option value="used">Pre-owned</option>
          </select>
        </label>

        <label>
          Condition
          <select
            value={form.condition}
            onChange={(e) =>
              update("condition", e.target.value)
            }
          >
            {(
              form.type === "new"
                ? ["new"]
                : ["like-new", "good", "fair"]
            ).map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </select>
        </label>

        <label>
          Price in rupees
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={form.price}
            onChange={(e) => update("price", e.target.value)}
          />
        </label>

        <label>
          Stock
          <input
            required
            type="number"
            min="0"
            disabled={form.type === "used"}
            value={form.stock}
            onChange={(e) => update("stock", e.target.value)}
          />
        </label>

        <label>
          Location
          <input
            value={form.location}
            onChange={(e) =>
              update("location", e.target.value)
            }
          />
        </label>

        <label className="col-span-full">
          Description
          <textarea
            required
            minLength={3}
            maxLength={5000}
            value={form.description}
            onChange={(e) =>
              update("description", e.target.value)
            }
          />
        </label>

        {form.type === "used" && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={form.negotiable}
              onChange={(e) =>
                update("negotiable", e.target.checked)
              }
            />
            Allow price negotiation
          </label>
        )}

        <button className="btn" disabled={busy}>
          {editId ? "Update product" : "Publish product"}
        </button>
      </form>

      <ErrorMessage error={query.error} />

      <Heading title="My listings" />

      {query.loading && <Loading />}

      <div className="product-grid">
        {products.map((product) => (
          <div key={product._id} className="panel">
            <ProductImage product={product} />

            <strong>{product.name}</strong>
            <p>{money(product.pricePaise)}</p>
            <span className="status">{product.status}</span>

            <label>
              Upload product image
              <input
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={(e) =>
                  upload(product, e.target.files?.[0])
                }
              />
            </label>

            <div className="flex gap-2">
              <button
                className="btn btn-outline"
                onClick={() => startEdit(product)}
              >
                Edit
              </button>

              <button
                className="btn btn-outline"
                onClick={() => archive(product)}
              >
                Archive
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ========================================
// NEGOTIATION OFFERS
// ========================================

function Offers() {
  const {
    request,
    notify,
    profile,
  } = useApp();

  const query = useQuery(API.offers);

  const offers = rowsOf(query.result, "offers");

  async function action(offer, type) {
    try {
      const body = {
        expectedRevision: offer.revision,
      };

      if (type === "counter") {
        const amount = window.prompt(
          "Enter counter offer in rupees"
        );

        if (amount === null) return;

        body.amountPaise =
          Math.round(Number(amount) * 100);

        if (
          !Number.isSafeInteger(body.amountPaise) ||
          body.amountPaise <= 0
        ) {
          throw new Error("Invalid offer amount");
        }
      }

      await request(
        API.offerAction(offer._id, type),

        {
          method: "PATCH",
          body,
        }
      );

      query.reload();
      notify("Offer updated");
    } catch (error) {
      notify(error.message);
    }
  }

  async function addToCart(offer) {
    try {
      await request(API.cartItems, {
        method: "POST",
        body: {
          productId: idOf(offer.productId),
          quantity: 1,
        },
      });

      notify("Reserved product added to cart");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="Price negotiations" />

      <ErrorMessage error={query.error} />

      {query.loading && <Loading />}

      {!query.loading && !offers.length && (
        <Empty text="No offers yet." />
      )}

      {offers.map((offer) => {
        const proposedBy = idOf(offer.proposedBy);

        const canRespond =
          offer.status === "pending" &&
          (
            !proposedBy ||
            proposedBy !== idOf(profile)
          );

        return (
          <div className="panel order-card" key={offer._id}>
            <div className="flex justify-between">
              <Link
                to={`/product/${idOf(offer.productId)}`}
                className="text-link"
              >
                {offer.productId?.name || "View product"}
              </Link>

              <span className="status">
                {offer.status}
              </span>
            </div>

            <h2>{money(offer.amountPaise)}</h2>

            <p className="muted">
              Offer revision: {offer.revision}
            </p>

            {canRespond && (
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn"
                  onClick={() => action(offer, "accept")}
                >
                  Accept
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() => action(offer, "counter")}
                >
                  Counter offer
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() => action(offer, "reject")}
                >
                  Reject
                </button>
              </div>
            )}

            {offer.status === "accepted" &&
              idOf(offer.buyerId) === idOf(profile) && (
                <button
                  className="btn"
                  onClick={() => addToCart(offer)}
                >
                  Purchase at agreed price
                </button>
              )}
          </div>
        );
      })}
    </>
  );
}

// ========================================
// REAL-TIME CHAT
// ========================================

function Chat() {
  const { request, profile, notify } = useApp();

  const [params, setParams] = useSearchParams();

  const conversationId = params.get("id") || "";

  const conversations = useQuery(
    API.conversations
  );

  const chats = rowsOf(
    conversations.result,
    "conversations"
  );

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [before, setBefore] = useState(null);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [connection, setConnection] = useState("REST");

  const attempt = useRef(null);

  const bottom = useRef(null);

  function mergeMessages(incoming) {
    setMessages((previous) => {
      const merged = new Map(
        previous.map((message) => [
          message._id,
          message,
        ])
      );

      incoming.forEach((message) => {
        merged.set(message._id, message);
      });

      return [...merged.values()].sort(
        (a, b) => a.sequence - b.sequence
      );
    });
  }

  const refreshMessages = useCallback(async () => {
    if (!conversationId) return;

    try {
      const result = await request(
        `${API.messages(conversationId)}?limit=50`
      );

      return result;
    } catch (error) {
      throw error;
    }
  }, [conversationId, request]);

  useEffect(() => {
    if (!conversationId) return;

    let active = true;

    setMessages([]);
    setBefore(null);
    setChatError("");

    const refresh = async () => {
      try {
        const result = await refreshMessages();

        if (!active || !result) return;

        mergeMessages(rowsOf(result, "messages"));

        setBefore(
          (previous) =>
            previous ??
            result.pagination?.nextBefore ??
            null
        );

        setChatError("");
      } catch (error) {
        if (active) setChatError(error.message);
      }
    };

    refresh();

    // REST fallback also handles missed events

    const interval = setInterval(refresh, 10000);

    let pusher;

    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;

    setConnection("REST");

    if (key && cluster) {
      pusher = new Pusher(key, {
        cluster,

        forceTLS: true,

        channelAuthorization: {
          customHandler: (
            { socketId, channelName },
            callback
          ) => {
            request(API.chatAuthorize, {
              method: "POST",

              body: {
                socket_id: socketId,
                channel_name: channelName,
              },
            })
              .then((data) => callback(null, data))
              .catch((error) => callback(error, null));
          },
        },
      });

      const channelName =
        `private-conversation-${conversationId}`;

      const channel = pusher.subscribe(channelName);

      channel.bind(
        "pusher:subscription_succeeded",
        () => {
          if (active) setConnection("Live");
          refresh();
        }
      );

      channel.bind(
        "pusher:subscription_error",
        () => {
          if (active) setConnection("REST");
        }
      );

      channel.bind("message-new", () => {
        refresh();
        conversations.reload();
      });

      pusher.connection.bind("state_change", ({ current }) => {
        if (active && current !== "connected") {
          setConnection("REST");
        }
      });
    }

    return () => {
      active = false;
      clearInterval(interval);
      pusher?.disconnect();
    };
  }, [
    conversationId,
    request,
    refreshMessages,
    conversations.reload,
  ]);

  useEffect(() => {
    bottom.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages.length]);

  async function loadOlder() {
    if (!before || !conversationId) return;

    try {
      const result = await request(
        `${API.messages(conversationId)}?limit=50&before=${before}`
      );

      mergeMessages(rowsOf(result, "messages"));

      setBefore(
        result.pagination?.nextBefore || null
      );
    } catch (error) {
      notify(error.message);
    }
  }

  async function send(e) {
    e.preventDefault();

    if (!text.trim() || !conversationId || busy) {
      return;
    }

    const value = text.trim();

    if (
      attempt.current?.text !== value ||
      attempt.current?.conversationId !== conversationId
    ) {
      attempt.current = {
        text: value,
        conversationId,
        clientMessageId: crypto.randomUUID(),
      };
    }

    setBusy(true);

    try {
      const result = await request(
        API.messages(conversationId),

        {
          method: "POST",

          body: {
            text: value,
            clientMessageId:
              attempt.current.clientMessageId,
          },
        }
      );

      mergeMessages([dataOf(result)]);

      attempt.current = null;
      setText("");

      conversations.reload();
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function markRead() {
    if (!messages.length) return;

    try {
      await request(
        API.markRead(conversationId),

        {
          method: "PATCH",

          body: {
            throughSequence:
              messages[messages.length - 1].sequence,
          },
        }
      );

      conversations.reload();
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="Messages" />

      <div className="chat-layout">
        <aside className="conversation-list">
          <ErrorMessage error={conversations.error} />

          {conversations.loading && <Loading />}

          {chats.map((chat) => (
            <button
              key={chat._id}
              className={
                `conversation ${
                  conversationId === chat._id
                    ? "active"
                    : ""
                }`
              }
              onClick={() =>
                setParams({ id: chat._id })
              }
            >
              <strong>
                {chat.otherParty?.firstName || "User"}
              </strong>

              <p>{chat.productId?.name}</p>
              <small>{chat.lastMessage}</small>

              {chat.unreadCount > 0 && (
                <span className="unread">
                  {chat.unreadCount}
                </span>
              )}
            </button>
          ))}
        </aside>

        <section className="chat-panel">
          {!conversationId ? (
            <Empty text="Select a conversation." />
          ) : (
            <>
              <div className="chat-header">
                <span className="status">{connection}</span>

                <button
                  className="text-link"
                  onClick={markRead}
                >
                  Mark as read
                </button>
              </div>

              <ErrorMessage error={chatError} />

              <div className="message-list">
                {before && (
                  <button onClick={loadOlder}>
                    Load earlier messages
                  </button>
                )}

                {messages.map((message) => (
                  <div
                    key={message._id}
                    className={`message ${
                      idOf(message.senderId) === idOf(profile)
                        ? "mine"
                        : "theirs"
                    }`}
                  >
                    {message.text}

                    <small>
                      {new Date(
                        message.createdAt
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </div>
                ))}

                <div ref={bottom} />
              </div>

              <form
                className="message-form"
                onSubmit={send}
              >
                <input
                  value={text}
                  maxLength={1000}
                  placeholder="Type a message..."
                  onChange={(e) => setText(e.target.value)}
                />

                <button
                  className="btn"
                  disabled={busy || !text.trim()}
                  aria-label="Send message"
                >
                  <Send size={19} />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}

// ========================================
// ACCOUNT PAGE
// ========================================

function Account() {
  const { user } = useUser();

  const { profile, request, notify } = useApp();

  const query = useQuery(API.myReviews);

  const reviews = rowsOf(query.result, "reviews");

  async function edit(review) {
    const comment = window.prompt(
      "Edit review",
      review.comment
    );

    if (!comment?.trim()) return;

    try {
      await request(API.review(review._id), {
        method: "PATCH",
        body: { comment },
      });

      query.reload();
      notify("Review updated");
    } catch (error) {
      notify(error.message);
    }
  }

  async function remove(review) {
    if (!window.confirm("Delete this review?")) return;

    try {
      await request(API.review(review._id), {
        method: "DELETE",
      });

      query.reload();
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Heading title="My account" />

      <div className="panel account-header">
        <img src={user?.imageUrl} alt="Profile" />

        <div>
          <h2>{user?.fullName}</h2>

          <p>
            {user?.primaryEmailAddress?.emailAddress}
          </p>

          <p className="muted">
            {profile?.roles?.join(", ")}
          </p>
        </div>

        <UserButton />
      </div>

      <AddressManager />

      <Heading title="My reviews" />

      <ErrorMessage error={query.error} />

      {reviews.map((review) => (
        <div className="panel order-card" key={review._id}>
          <span className="stars">
            {"★".repeat(review.rating)}
          </span>

          <strong>{review.title}</strong>
          <p>{review.comment}</p>

          <div className="flex gap-2">
            <button
              className="btn btn-outline"
              onClick={() => edit(review)}
            >
              Edit
            </button>

            <button
              className="btn btn-outline"
              onClick={() => remove(review)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

// ========================================
// ADMIN DASHBOARD
// ========================================

function Admin() {
  const { request, notify } = useApp();

  const [tab, setTab] = useState("dashboard");
  const [page, setPage] = useState(1);

  const query = useQuery(
    `${API.admin(tab)}${
      tab === "dashboard" || tab === "analytics/sales"
        ? ""
        : `?page=${page}&limit=20`
    }`
  );

  const data = dataOf(query.result);

  const records = rowsOf(query.result, tab);

  const analytics = tab === "analytics/sales"
    ? rowsOf(query.result, "sales")
    : [];

  const maxValue = Math.max(
    1,
    ...analytics.map(
      (item) => item.deliveredValuePaise || 0
    )
  );

  async function moderate(record) {
    const reason = window.prompt(
      "Reason for this moderation action"
    );

    if (!reason?.trim()) return;

    try {
      if (tab === "users") {
        await request(
          API.admin(`users/${record._id}/status`),

          {
            method: "PATCH",

            body: {
              isActive: !record.isActive,
              reason,
            },
          }
        );
      }

      if (tab === "products") {
        await request(
          API.admin(`products/${record._id}/archive`),
          {
            method: "PATCH",
            body: { reason },
          }
        );
      }

      if (tab === "reviews") {
        await request(
          API.admin(`reviews/${record._id}`),

          {
            method: "DELETE",
            body: { reason },
          }
        );
      }

      query.reload();
      notify("Admin action completed");
    } catch (error) {
      notify(error.message);
    }
  }

  const stats = [
    ["Total users", data.users?.total],
    ["Active sellers", data.users?.sellers],
    ["Active products", data.products?.active],
    ["Total orders", data.orders?.total],
    ["Delivered orders", data.orders?.delivered],
    ["Total reviews", data.reviews?.total],
    [
      "Delivered order value",
      money(data.financials?.deliveredValuePaise),
    ],
    [
      "Paid delivered value",
      money(data.financials?.paidDeliveredValuePaise),
    ],
  ];

  return (
    <>
      <Heading title="Admin dashboard" />

      <div className="admin-tabs">
        {[
          "dashboard",
          "users",
          "products",
          "orders",
          "reviews",
          "analytics/sales",
          "logs",
        ].map((value) => (
          <button
            key={value}
            className={`btn ${
              tab === value ? "" : "btn-outline"
            }`}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
          >
            {value}
          </button>
        ))}
      </div>

      <ErrorMessage error={query.error} />

      {query.loading ? (
        <Loading />
      ) : tab === "dashboard" ? (
        <div className="stats-grid">
          {stats.map(([label, value]) => (
            <div className="stat-card" key={label}>
              <LayoutDashboard size={23} />
              <p>{label}</p>
              <strong>{value ?? 0}</strong>
            </div>
          ))}
        </div>
      ) : tab === "analytics/sales" ? (
        <div className="panel">
          <h2>Delivered order value</h2>

          {analytics.map((item) => (
            <div key={item.date}>
              <div className="flex justify-between">
                <span>{item.date}</span>
                <strong>
                  {money(item.deliveredValuePaise)}
                </strong>
              </div>

              <div className="chart-track">
                <div
                  style={{
                    width: `${
                      item.deliveredValuePaise /
                        maxValue *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}

          {!analytics.length && (
            <Empty text="No sales data yet." />
          )}
        </div>
      ) : (
        <div className="panel">
          {records.map((record) => (
            <div className="admin-row" key={record._id}>
              <div className="flex-1">
                <strong>
                  {record.name ||
                    record.firstName ||
                    record.title ||
                    record.action ||
                    record._id.slice(-8)}
                </strong>

                <p>
                  {record.email ||
                    record.comment ||
                    record.reason ||
                    record.status ||
                    ""}
                </p>

                {record.totalPaise !== undefined && (
                  <p>{money(record.totalPaise)}</p>
                )}

                {tab === "users" && (
                  <p>
                    {record.isActive ? "Active" : "Suspended"}
                    {" · "}
                    {record.roles?.join(", ")}
                  </p>
                )}
              </div>

              {tab === "users" &&
                !record.roles?.includes("admin") && (
                  <button
                    className="btn btn-outline"
                    onClick={() => moderate(record)}
                  >
                    {record.isActive
                      ? "Suspend"
                      : "Activate"}
                  </button>
                )}

              {tab === "products" &&
                record.status === "active" && (
                  <button
                    className="btn btn-outline"
                    onClick={() => moderate(record)}
                  >
                    Archive
                  </button>
                )}

              {tab === "reviews" && (
                <button
                  className="btn btn-outline"
                  onClick={() => moderate(record)}
                >
                  Remove review
                </button>
              )}
            </div>
          ))}

          {!records.length && <Empty />}

          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            {page}

            <button
              disabled={
                page >= (
                  query.result?.pagination?.totalPages || 1
                )
              }
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ========================================
// FOOTER
// ========================================

function Footer() {
  return (
    <footer className="footer">
      <Link to="/" className="logo">
        <Recycle size={25} /> ReCart
      </Link>

      <p>A marketplace for new and pre-owned products.</p>

      <div className="flex flex-wrap gap-5">
        <Link to="/shop">Marketplace</Link>
        <Link to="/seller">Sell products</Link>
        <Link to="/account">My account</Link>
      </div>

      <p className="muted">
        © {new Date().getFullYear()} ReCart
      </p>
    </footer>
  );
}

// ========================================
// ROUTING
// ========================================

function Layout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <Navbar />

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/shop" element={<Shop />} />

          <Route
            path="/product/:id"
            element={<ProductDetails />}
          />

          <Route
            path="/cart"
            element={
              <Protected><Cart /></Protected>
            }
          />

          <Route
            path="/wishlist"
            element={
              <Protected><Wishlist /></Protected>
            }
          />

          <Route
            path="/checkout"
            element={
              <Protected><Checkout /></Protected>
            }
          />

          <Route
            path="/orders"
            element={
              <Protected><Orders /></Protected>
            }
          />

          <Route
            path="/seller"
            element={
              <Protected><SellerDashboard /></Protected>
            }
          />

          <Route
            path="/seller/orders"
            element={
              <Protected><Orders seller /></Protected>
            }
          />

          <Route
            path="/offers"
            element={
              <Protected><Offers /></Protected>
            }
          />

          <Route
            path="/chat"
            element={
              <Protected><Chat /></Protected>
            }
          />

          <Route
            path="/account"
            element={
              <Protected><Account /></Protected>
            }
          />

          <Route
            path="/admin"
            element={
              <Protected admin><Admin /></Protected>
            }
          />

          <Route
            path="*"
            element={
              <div className="empty">
                <h1>Page not found</h1>
                <Link className="btn" to="/">
                  Return home
                </Link>
              </div>
            }
          />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Layout />
    </AppProvider>
  );
}