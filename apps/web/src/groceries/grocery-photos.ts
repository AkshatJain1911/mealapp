/** Real photos for grocery items, by ingredient id (144 px squares, 2–10 KB). An item without one keeps its drawn icon. */
import type { StaticImageData } from 'next/image';
import apple from '@/photos/groceries/apple.webp';
import banana from '@/photos/groceries/banana.webp';
import bread from '@/photos/groceries/bread.webp';
import brinjal from '@/photos/groceries/brinjal.webp';
import cabbage from '@/photos/groceries/cabbage.webp';
import capsicum from '@/photos/groceries/capsicum.webp';
import carrot from '@/photos/groceries/carrot.webp';
import cauliflower from '@/photos/groceries/cauliflower.webp';
import chanaDal from '@/photos/groceries/chana-dal.webp';
import chicken from '@/photos/groceries/chicken.webp';
import coconut from '@/photos/groceries/coconut.webp';
import corianderLeaves from '@/photos/groceries/coriander-leaves.webp';
import cucumber from '@/photos/groceries/cucumber.webp';
import curd from '@/photos/groceries/curd.webp';
import curryLeaves from '@/photos/groceries/curry-leaves.webp';
import eggs from '@/photos/groceries/eggs.webp';
import fish from '@/photos/groceries/fish.webp';
import frenchBeans from '@/photos/groceries/french-beans.webp';
import garlic from '@/photos/groceries/garlic.webp';
import ginger from '@/photos/groceries/ginger.webp';
import greenChilli from '@/photos/groceries/green-chilli.webp';
import greenPeas from '@/photos/groceries/green-peas.webp';
import kabuliChana from '@/photos/groceries/kabuli-chana.webp';
import kalaChana from '@/photos/groceries/kala-chana.webp';
import lemon from '@/photos/groceries/lemon.webp';
import makhana from '@/photos/groceries/makhana.webp';
import masoorDal from '@/photos/groceries/masoor-dal.webp';
import milk from '@/photos/groceries/milk.webp';
import mooli from '@/photos/groceries/mooli.webp';
import moongWhole from '@/photos/groceries/moong-whole.webp';
import mushroom from '@/photos/groceries/mushroom.webp';
import okra from '@/photos/groceries/okra.webp';
import onion from '@/photos/groceries/onion.webp';
import orange from '@/photos/groceries/orange.webp';
import paneer from '@/photos/groceries/paneer.webp';
import pav from '@/photos/groceries/pav.webp';
import peanuts from '@/photos/groceries/peanuts.webp';
import potato from '@/photos/groceries/potato.webp';
import prawns from '@/photos/groceries/prawns.webp';
import rajma from '@/photos/groceries/rajma.webp';
import rice from '@/photos/groceries/rice.webp';
import shakarkandi from '@/photos/groceries/shakarkandi.webp';
import spinach from '@/photos/groceries/spinach.webp';
import sweetCorn from '@/photos/groceries/sweet-corn.webp';
import tomato from '@/photos/groceries/tomato.webp';
import toorDal from '@/photos/groceries/toor-dal.webp';

export const GROCERY_PHOTOS: Readonly<Record<string, StaticImageData>> = {
  apple,
  banana,
  bread,
  brinjal,
  cabbage,
  capsicum,
  carrot,
  cauliflower,
  'chana-dal': chanaDal,
  chicken,
  coconut,
  'coriander-leaves': corianderLeaves,
  cucumber,
  curd,
  'curry-leaves': curryLeaves,
  eggs,
  fish,
  'french-beans': frenchBeans,
  garlic,
  ginger,
  'green-chilli': greenChilli,
  'green-peas': greenPeas,
  'kabuli-chana': kabuliChana,
  'kala-chana': kalaChana,
  lemon,
  makhana,
  'masoor-dal': masoorDal,
  milk,
  mooli,
  'moong-whole': moongWhole,
  mushroom,
  okra,
  onion,
  orange,
  paneer,
  pav,
  peanuts,
  potato,
  prawns,
  rajma,
  rice,
  shakarkandi,
  spinach,
  'sweet-corn': sweetCorn,
  tomato,
  'toor-dal': toorDal,
  // The same thing in another pack.
  'fresh-peas': greenPeas,
  'basmati-rice': rice,
};
