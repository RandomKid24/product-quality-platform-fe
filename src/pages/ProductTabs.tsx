import { ProductFrame } from '@/products/ProductFrame'
import { RuleList } from './Rules'
import { SurveyList } from './Surveys'

export const ProductSurveys = () => <ProductFrame>{(product) => <SurveyList product={product.id} />}</ProductFrame>
export const ProductRules = () => <ProductFrame>{(product) => <RuleList product={product.id} />}</ProductFrame>
