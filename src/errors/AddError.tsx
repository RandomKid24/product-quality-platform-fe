import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { useAddError } from '@/api/errors'
import type { Meta, Named } from '@/api/tickets'
import { Modal } from '@/components/Modal'
import { SelectField } from '@/components/SelectField'
import { TextArea } from '@/components/TextArea'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { PlusIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'
import { namedOptions } from '@/lib/options'

const short = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`)
const schema = z.object({
  product_id: z.string().min(1, 'Pick a product.'),
  title: short(500).min(1, 'This is required.'),
  error_type: short(255),
  severity: z.string(),
  environment: z.string(),
  stacktrace: z.string().max(100000, 'Use 100,000 characters or fewer.'),
  page: short(500),
})
type Values = z.infer<typeof schema>

export function AddError({ meta, products, product, onClose }: { meta: Meta; products: Named[]; product: string; onClose: () => void }) {
  const add = useAddError()
  const navigate = useNavigate()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { product_id: product, title: '', error_type: '', severity: 'medium', environment: 'production', stacktrace: '', page: '' },
  })
  const submit = handleSubmit(async (values) => {
    setProblem(null)
    try {
      const group = await add.mutateAsync({ ...values, product_id: Number(values.product_id) })
      toast.success(group.occurrence_count === 1 ? 'Error added.' : 'The same error was there already, so this was added to it.')
      void navigate(`/errors/${group.id}`)
    } catch (error) {
      setProblem(formProblem(error as Error, setError as UseFormSetError<FieldValues>, Object.keys(schema.shape)))
    }
  })
  return (
    <Modal title="Add error" description="The same title, type and stack trace is counted with the error that is already there." onClose={onClose}>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
        <SelectField control={control} name="product_id" label="Product" placeholder="Pick a product" options={namedOptions(products)} error={errors.product_id?.message} />
        <Field label="Title" error={errors.title?.message}><Input {...register('title')} autoComplete="off" /></Field>
        <Field label="Error type" error={errors.error_type?.message} hint="Optional, such as TypeError."><Input {...register('error_type')} autoComplete="off" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField control={control} name="severity" label="Severity" options={meta.error_severities} error={errors.severity?.message} />
          <SelectField control={control} name="environment" label="Environment" options={meta.product_environments} error={errors.environment?.message} />
        </div>
        <Field label="Where it happened" error={errors.page?.message} hint="Optional, such as a page address."><Input {...register('page')} autoComplete="off" /></Field>
        <Field label="Stack trace" error={errors.stacktrace?.message} hint="Optional."><TextArea {...register('stacktrace')} className="font-mono text-xs" /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" className="pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add error</Button>
        </div>
      </form>
    </Modal>
  )
}
