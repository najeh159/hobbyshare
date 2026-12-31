import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Loader2, Send, Sparkles, X } from 'lucide-react';
import { Field, Input, Select, Textarea } from '../ui/Field.jsx';
import Button from '../ui/Button.jsx';
import ImageWithFallback from '../ui/ImageWithFallback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCategories } from '../../context/CategoryContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { CONDITIONS, COUNTRIES, conditionLabel } from '../../lib/constants.js';
import { addDaysISO, todayISO } from '../../lib/dates.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  condition: 'Good',
  dailyPrice: '',
  currency: 'EUR',
  countryCode: '',
  city: '',
  from: todayISO(),
  to: addDaysISO(todayISO(), 180),
};

export default function ListingForm({ listing = null, mode = 'create' }) {
  const { user } = useAuth();
  const { categories, refresh: refreshCategories } = useCategories();
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    city: user?.location?.city || '',
    countryCode: user?.location?.countryCode || '',
  }));
  const [existingImages, setExistingImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [categoryRequestOpen, setCategoryRequestOpen] = useState(false);
  const [categoryRequest, setCategoryRequest] = useState({ name: '', note: '' });
  const [categoryRequestError, setCategoryRequestError] = useState('');
  const [categoryRequesting, setCategoryRequesting] = useState(false);
  const [categoryRequestSent, setCategoryRequestSent] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setForm({
      title: listing.title || '',
      description: listing.description || '',
      category: listing.category || '',
      condition: listing.condition || 'Good',
      dailyPrice: listing.currency === 'EUR' ? String(listing.dailyPrice ?? '') : '',
      currency: 'EUR',
      countryCode: listing.location?.countryCode || user?.location?.countryCode || '',
      city: listing.location?.city || '',
      from: listing.availability?.from || todayISO(),
      to: listing.availability?.to || addDaysISO(todayISO(), 180),
    });
    setExistingImages(listing.images || []);
  }, [listing]);

  useEffect(
    () => () => {
      files.forEach((file) => URL.revokeObjectURL(file.preview));
    },
    // Only clean up on unmount; new previews are revoked when removed individually.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const totalPhotos = existingImages.length + files.length;
  const remaining = 6 - totalPhotos;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList);
    if (!incoming.length) return;

    if (remaining <= 0) {
      toast.error('You can add up to 6 photos.');
      return;
    }

    const accepted = [];
    for (const file of incoming.slice(0, remaining)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error(`${file.name} is not a JPG, PNG, or WebP image.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }
      accepted.push({ file, preview: URL.createObjectURL(file) });
    }

    if (incoming.length > remaining) toast.info('Only the photos that fit were added.');
    setFiles((current) => [...current, ...accepted]);
    setErrors((current) => ({ ...current, images: undefined }));
  }

  function removeFile(index) {
    setFiles((current) => {
      const target = current[index];
      if (target) URL.revokeObjectURL(target.preview);
      return current.filter((_, i) => i !== index);
    });
  }

  function validate() {
    const next = {};
    if (form.title.trim().length < 4) next.title = 'Enter at least 4 characters.';
    if (form.description.trim().length < 20) next.description = 'Enter at least 20 characters.';
    if (!form.category) next.category = 'Select a category.';
    if (!form.condition) next.condition = 'Select a condition.';
    if (!form.dailyPrice || Number(form.dailyPrice) <= 0) next.dailyPrice = 'Enter a daily price greater than zero.';
    if (!form.countryCode) next.countryCode = 'Select a supported European country.';
    if (form.city.trim().length < 2) next.city = 'Enter a city.';
    if (!form.from || !form.to) next.availability = 'Select an availability period.';
    else if (form.to < form.from) next.to = 'The end date must be after the start date.';
    if (totalPhotos < 1) next.images = 'Add at least one photo.';
    if (totalPhotos > 6) next.images = 'You can add up to 6 photos.';
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast.error(nextErrors[Object.keys(nextErrors)[0]]);
      return;
    }

    setSubmitting(true);
    try {
      let uploadedUrls = [];
      if (files.length) {
        const upload = await api.upload(files.map((item) => item.file));
        uploadedUrls = upload.urls;
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        condition: form.condition,
        dailyPrice: Number(form.dailyPrice),
        currency: 'EUR',
        images: [...existingImages, ...uploadedUrls],
        location: {
          city: form.city.trim(),
          countryCode: form.countryCode,
        },
        availability: {
          from: form.from,
          to: form.to,
        },
      };

      const data =
        mode === 'edit'
          ? await api.patch(`/listings/${listing.id}`, payload)
          : await api.post('/listings', payload);

      toast.success(mode === 'edit' ? 'Listing updated.' : 'Your listing is live.');
      navigate(`/item/${data.listing.id}`);
    } catch (submitError) {
      const mapped = {};
      (submitError.errors || []).forEach((item) => {
        mapped[item.path] = item.message;
      });
      setErrors(mapped);
      toast.error(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleCategoryRequest() {
    setCategoryRequestOpen((open) => !open);
    if (!categoryRequestOpen) refreshCategories();
  }

  async function submitCategoryRequest() {
    if (categoryRequest.name.trim().length < 2) {
      setCategoryRequestError('Give the category a name.');
      return;
    }

    setCategoryRequesting(true);
    setCategoryRequestError('');
    try {
      await api.post('/categories/requests', {
        name: categoryRequest.name.trim(),
        note: categoryRequest.note.trim(),
      });
      setCategoryRequest({ name: '', note: '' });
      setCategoryRequestSent(true);
      toast.success('Category request sent — an administrator will review it.');
      await refreshCategories();
    } catch (requestError) {
      setCategoryRequestError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setCategoryRequesting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Basics</h2>
          <span className="text-xs text-muted">Step 1 of 3</span>
        </div>

        <div className="mt-6 space-y-5">
          <Field label="Listing title" htmlFor="title" error={errors.title} required>
            <Input
              id="title"
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder="e.g. Fujifilm X-T4 with a 35mm lens"
              maxLength={100}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category" htmlFor="category" error={errors.category} required>
              <Select
                id="category"
                value={form.category}
                onChange={(event) => update('category', event.target.value)}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label || category.value}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Condition" htmlFor="condition" error={errors.condition} required>
              <Select
                id="condition"
                value={form.condition}
                onChange={(event) => update('condition', event.target.value)}
              >
                {CONDITIONS.map((condition) => (
                  <option key={condition} value={condition}>
                    {conditionLabel(condition)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="rounded-2xl border border-line bg-bone/40 p-4">
            <button
              type="button"
              onClick={toggleCategoryRequest}
              className="flex w-full items-center justify-between gap-3 text-start"
              aria-expanded={categoryRequestOpen}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-lime-soft text-ink">
                  <Sparkles size={14} />
                </span>
                Can't find your category?
              </span>
              <span className="text-[11px] font-medium text-muted">
                {categoryRequestOpen ? 'Close' : 'Request a category'}
              </span>
            </button>

            {categoryRequestOpen && (
              <div className="mt-4 space-y-3 border-t border-line/70 pt-4">
                <p className="text-[11px] leading-5 text-muted">
                  Suggest a category for an administrator to review. If approved, it will appear in
                  the category lists, and we'll let you know by email.
                </p>

                <Field label="Category name" htmlFor="category-request-name">
                  <Input
                    id="category-request-name"
                    value={categoryRequest.name}
                    onChange={(event) => {
                      setCategoryRequest((current) => ({ ...current, name: event.target.value }));
                      setCategoryRequestError('');
                    }}
                    placeholder="e.g. Pottery and ceramics"
                    maxLength={40}
                  />
                </Field>

                <Field
                  label="What will you list?"
                  htmlFor="category-request-note"
                  hint="Optional — a short example helps with the review."
                >
                  <Textarea
                    id="category-request-note"
                    value={categoryRequest.note}
                    onChange={(event) =>
                      setCategoryRequest((current) => ({ ...current, note: event.target.value }))
                    }
                    placeholder="A pottery kiln, wheel, and clay tools for weekend workshops…"
                    maxLength={300}
                    rows={2}
                  />
                </Field>

                {categoryRequestSent && !categoryRequestError && (
                  <p className="text-xs font-medium text-ink">
                    Request sent. You can continue your listing with an existing category.
                  </p>
                )}
                {categoryRequestError && (
                  <p className="text-xs font-medium text-danger">{categoryRequestError}</p>
                )}

                <Button
                  type="button"
                  size="sm"
                  icon={Send}
                  loading={categoryRequesting}
                  onClick={submitCategoryRequest}
                >
                  Send request
                </Button>
              </div>
            )}
          </div>

          <Field
            label="Description"
            htmlFor="description"
            error={errors.description}
            hint="Describe what's included, pickup details, and anything the renter should know."
            required
          >
            <Textarea
              id="description"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="Tell us about the item, its condition, and what's included…"
              maxLength={2000}
              rows={6}
            />
          </Field>
          <p className="-mt-3 text-end text-[11px] text-muted">{form.description.length}/2000</p>
        </div>
      </section>

      <section className="card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold">Photos</h2>
              <p className="mt-1 text-xs text-muted">Up to 6 photos, 5 MB each. JPG, PNG, or WebP.</p>
          </div>
          <span className="text-xs text-muted">Step 2 of 3</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {existingImages.map((url, index) => (
            <div key={`${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-2xl bg-line/50">
              <ImageWithFallback src={url} alt="Listing photo" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setExistingImages((current) => current.filter((_, i) => i !== index))}
                className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/75 text-bone backdrop-blur transition hover:bg-ink"
                aria-label="Remove photo"
              >
                <X size={13} />
              </button>
              {index === 0 && (
                <span className="absolute bottom-2 start-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold">
                  Cover photo
                </span>
              )}
            </div>
          ))}

          {files.map((item, index) => (
            <div key={item.preview} className="group relative aspect-square overflow-hidden rounded-2xl bg-line/50">
              <img src={item.preview} alt="Photo preview" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/75 text-bone backdrop-blur transition hover:bg-ink"
                aria-label="Remove photo"
              >
                <X size={13} />
              </button>
              <span className="absolute bottom-2 start-2 rounded-full bg-ink/75 px-2 py-0.5 text-[10px] font-semibold text-bone">
                New
              </span>
            </div>
          ))}

          {remaining > 0 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files);
              }}
              className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 text-center text-xs transition ${
                dragging
                  ? 'border-ink bg-lime-soft/60'
                  : 'border-line bg-bone/40 text-muted hover:border-ink/30 hover:text-ink'
              }`}
            >
              <ImagePlus size={22} />
              <span className="font-medium">Add photos</span>
              <span className="text-[10px] text-muted">{remaining} spots left</span>
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
        {errors.images && <p className="mt-2 text-xs font-medium text-danger">{errors.images}</p>}
        {files.length > 0 && (
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
            <Loader2 size={12} /> New photos will upload when you publish.
          </p>
        )}
      </section>

      <section className="card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Price and availability</h2>
          <span className="text-xs text-muted">Step 3 of 3</span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Daily price" htmlFor="price" error={errors.dailyPrice} required>
            <div className="flex items-center gap-2">
              <Input
                id="price"
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={form.dailyPrice}
                onChange={(event) => update('dailyPrice', event.target.value)}
                placeholder="25"
                className="hide-number-spin"
              />
              <span className="shrink-0 rounded-xl bg-bone px-3 py-2.5 text-xs font-semibold text-muted">
                EUR / day
              </span>
            </div>
          </Field>

          {mode === 'edit' && listing?.currency !== 'EUR' && (
            <p className="text-xs leading-5 text-amber-800 sm:col-span-2">
              This listing was priced in a legacy currency. Enter its new price in euros before saving; the old amount has not been converted automatically.
            </p>
          )}

          <Field label="Country" htmlFor="country" error={errors.countryCode} required>
            <Select
              id="country"
              value={form.countryCode}
              onChange={(event) => update('countryCode', event.target.value)}
            >
              <option value="">Select a country</option>
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="City" htmlFor="city" error={errors.city} required>
            <Input
              id="city"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
              placeholder="e.g. Dublin"
              maxLength={60}
            />
          </Field>

          <Field label="Available from" htmlFor="available-from" error={errors.availability} required>
            <Input
              id="available-from"
              type="date"
              value={form.from}
              min={mode === 'create' ? todayISO() : undefined}
              onChange={(event) => update('from', event.target.value)}
            />
          </Field>

          <Field label="Available until" htmlFor="available-to" error={errors.to} required>
            <Input
              id="available-to"
              type="date"
              value={form.to}
              min={form.from || todayISO()}
              onChange={(event) => update('to', event.target.value)}
            />
          </Field>
        </div>

        <div className="mt-5 rounded-2xl bg-bone/70 p-4 text-xs leading-5 text-muted">
          Prices are in euros, and payment is made in cash at pickup. HobbyShare does not charge a
          commission or process payments. Arrange any deposit directly with the renter.
        </div>
      </section>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate(-1)}
          className="sm:w-auto"
        >
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={submitting} className="sm:min-w-52">
          {mode === 'edit' ? 'Save changes' : 'Publish listing'}
        </Button>
      </div>
    </form>
  );
}
