import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { createProduct, saveProduct, useKeySuggestion, useProduct, useProductChange, useProductSettings, type ProductEdit, type ProductSettings } from '@/api/products'
import { useMeta, type Meta } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { TextArea } from '@/components/TextArea'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ChevronLeftIcon, PlusIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { NoAccess } from '@/pages/NoAccess'
import { Missing } from '@/products/ProductFrame'

/** A select cannot hold a blank value, and a blank icon means the default one. */
const DEFAULT = 'default'
const schema = z.object({
  name: z.string().trim().min(1, 'This is required.'),
  key: z.string().trim(),
  icon: z.string(),
  description: z.string(),
  default_environment: z.string(),
  discord_webhook_url: z.string().trim(),
})
type Values = z.infer<typeof schema>

function useSettled(value: string, ms = 400) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

function Form({ meta, saved }: { meta: Meta; saved?: ProductSettings }) {
  const navigate = useNavigate()
  const back = saved ? `/products/${saved.id}` : '/products'
  const save = useProductChange((body: ProductEdit) => (saved ? saveProduct(saved.id, body) : createProduct(body)))
  const [problem, setProblem] = useState<string | null>(null)
  const start: Values = {
    name: saved?.name ?? '', key: saved?.key ?? '', icon: saved?.icon || DEFAULT, description: saved?.description ?? '',
    default_environment: saved?.default_environment ?? 'production', discord_webhook_url: saved?.discord_webhook_url ?? '',
  }
  const { register, control, handleSubmit, setError, formState: { errors, dirtyFields } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: start })
  const key = useWatch({ control, name: 'key' }).trim()
  const name = useWatch({ control, name: 'name' }).trim()
  const suggestion = useKeySuggestion(useSettled(key ? '' : name), saved?.id)

  const submit = handleSubmit(async (values) => {
    setProblem(null)
    const all: ProductEdit = { ...values, icon: values.icon === DEFAULT ? '' : values.icon }
    // An edit sends only what changed.
    const body = saved ? Object.fromEntries(Object.entries(all).filter(([name]) => name in dirtyFields)) : all
    if (saved && Object.keys(body).length === 0) return void navigate(back)
    try {
      const product = await save.mutateAsync(body)
      toast.success(saved ? 'Product saved.' : 'Product created.')
      void navigate(`/products/${product.id}`, { replace: true })
    } catch (error) {
      setProblem(formProblem(error as Error, setError as UseFormSetError<FieldValues>, Object.keys(schema.shape)))
    }
  })

  const icons = [{ value: DEFAULT, label: 'Default' }, ...meta.product_icons.map((name) => ({ value: name, label: name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ') }))]
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className={cn(glass, 'grid gap-4 p-4 nav:p-5')}>
      <Field label="Name" error={errors.name?.message}><Input {...register('name')} className="bg-card" autoComplete="off" /></Field>
      <Field label="Ticket prefix" error={errors.key?.message}
        hint={!key && suggestion.data ? `Leave blank to get one from the name, such as ${suggestion.data.key}.` : 'Used in ticket numbers, such as AUM-014. Leave blank to get one from the name.'}>
        <Input {...register('key')} className="bg-card font-mono uppercase" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      </Field>
      <Field label="Description" error={errors.description?.message}>
        <TextArea {...register('description')} rows={4} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField control={control} name="default_environment" label="Default environment" options={meta.product_environments} error={errors.default_environment?.message} />
        <SelectField control={control} name="icon" label="Icon" options={icons} error={errors.icon?.message} />
      </div>
      <Field label="Discord webhook address" error={errors.discord_webhook_url?.message} hint="Optional. Messages about this product are posted there. Only owners and admins can see it.">
        <Input {...register('discord_webhook_url')} className="bg-card" type="url" autoComplete="off" spellCheck={false} />
      </Field>
      {problem && <Alert variant="danger">{problem}</Alert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button asChild variant="ghost" className="pointer-coarse:h-11"><Link to={back}><XIcon /> Cancel</Link></Button>
        <Button type="submit" className="pointer-coarse:h-11" loading={save.isPending} disabled={save.isPending}>
          {!save.isPending && (saved ? <CheckIcon /> : <PlusIcon />)} {saved ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}

function Page({ title, back, children }: { title: string; back: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={back}><ChevronLeftIcon /> Back</Link></Button>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  )
}

const loading = <div role="status" aria-label="Loading form"><SkeletonText lines={6} /></div>

function Failed({ error, retry }: { error: Error; retry: () => void }) {
  return <ErrorState title="Could not load the form" description={error.message}><Button onClick={retry}>Try again</Button></ErrorState>
}

export function NewProduct() {
  const meta = useMeta()
  return (
    <Page title="New product" back="/products">
      {meta.data ? <Form meta={meta.data} /> : meta.isError ? <Failed error={meta.error} retry={() => void meta.refetch()} /> : loading}
    </Page>
  )
}

/** The settings are asked for only by a person who may change them. */
function Edit({ id }: { id: number }) {
  const product = useProduct(id)
  if (isStatus(product.error, 404)) return <Missing />
  if (!product.data) return product.error ? <Failed error={product.error} retry={() => void product.refetch()} /> : loading
  return product.data.permissions.can_manage ? <EditSettings id={id} /> : <NoAccess message="Only people who manage this product can change it." />
}

function EditSettings({ id }: { id: number }) {
  const meta = useMeta()
  const settings = useProductSettings(id)
  if (isStatus(settings.error, 404)) return <Missing />
  if (meta.data && settings.data) return <Form meta={meta.data} saved={settings.data} />
  const error = settings.error ?? meta.error
  return error ? <Failed error={error} retry={() => { void settings.refetch(); void meta.refetch() }} /> : loading
}

export function EditProduct() {
  const { id = '' } = useParams()
  return (
    <Page title="Edit product" back={`/products/${id}`}>
      {/^\d{1,15}$/.test(id) ? <Edit key={id} id={Number(id)} /> : <Missing />}
    </Page>
  )
}
