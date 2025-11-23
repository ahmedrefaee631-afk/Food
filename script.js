
const recipes = {
};

const cache = {
  categories: null,
  areas: null,
  ingredients: null,
  filteredMeals: {},
  mealDetails: {}
};

function $id(id) { return document.getElementById(id); }
function createSpinnerHTML() {
  return `<div class="text-center my-5"><i class="fas fa-spinner fa-spin fa-3x text-white"></i></div>`;
}
function showPage(pageId) {
  const pages = ['galleryPage','categoriesPage','categoryRecipesPage','recipeDetail','searchPage','contactPage'];
  pages.forEach(p => { 
    const el = $id(p); 
    if (el) el.classList.add('d-none'); 
  });
  const tgt = $id(pageId);
  if (tgt) tgt.classList.remove('d-none');
}

let galleryPage, categoriesPage, categoryRecipesPage, recipeDetailPage, searchPage, contactPage, navOverlay;
let categoryRecipesGrid, categoriesGridRow, galleryRow;

document.addEventListener('DOMContentLoaded', () => {
  galleryPage = $id('galleryPage');
  categoriesPage = $id('categoriesPage');
  categoryRecipesPage = $id('categoryRecipesPage');
  recipeDetailPage = $id('recipeDetail');
  searchPage = $id('searchPage');
  contactPage = $id('contactPage');
  navOverlay = $id('navOverlay');

  categoryRecipesGrid = $id('categoryRecipesGrid');
  categoriesGridRow = categoriesPage ? categoriesPage.querySelector('.row.g-4') : null;
  galleryRow = galleryPage ? galleryPage.querySelector('.row.g-4') : null;

  initNavigation();
  initRecipeCards();
  initSearchFunctionality();
  initCategoriesInteractions();
  initCategoryRecipesBack();
  initContactPage();
  initBackButtons();

  showPage('galleryPage');
});

function initNavigation() {
  const hamburgerMenu = $id('hamburgerMenu');
  const closeNavBtn = $id('closeNav');

  if (hamburgerMenu) hamburgerMenu.addEventListener('click', () => navOverlay.classList.remove('d-none'));
  if (closeNavBtn) closeNavBtn.addEventListener('click', () => navOverlay.classList.add('d-none'));

  if (navOverlay) {
    navOverlay.addEventListener('click', (e) => { 
      if (e.target === navOverlay) navOverlay.classList.add('d-none'); 
    });
  }

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      const text = (this.textContent || '').trim().toLowerCase();
      if (navOverlay) navOverlay.classList.add('d-none');

      if (text.includes('search')) {
        showPage('searchPage');
      } else if (text.includes('categories')) {
        showPage('categoriesPage');
        const pageTitle = categoriesPage.querySelector('.page-title');
        if (pageTitle) pageTitle.textContent = 'Categories';
        if (!cache.categories && categoriesGridRow && categoriesGridRow.children.length === 0) getCategories();
      } else if (text.includes('contact')) {
        showPage('contactPage');
      } else if (text.includes('area')) {
        showPage('categoriesPage');
        const pageTitle = categoriesPage.querySelector('.page-title');
        if (pageTitle) pageTitle.textContent = 'Areas';
        if (!cache.areas) {
          getAreas(); 
        } else {
          displayAreaCards(cache.areas);
        }
      } else if (text.includes('ingredients')) {
        showPage('categoriesPage');
        const pageTitle = categoriesPage.querySelector('.page-title');
        if (pageTitle) pageTitle.textContent = 'Ingredients';
        if (!cache.ingredients) getIngredients(); 
        else displayIngredientsCards(cache.ingredients.slice(0,20));
      } else {
        alert('Functionality coming soon: ' + this.textContent.trim());
      }
    });
  });
}

function initBackButtons() {
  const backButtonFromCategories = $id('backButtonFromCategories');
  if (backButtonFromCategories) {
    backButtonFromCategories.addEventListener('click', function() {
      showPage('galleryPage');
    });
  }
}

function initRecipeCards() {
  document.querySelectorAll('.food-card').forEach(card => {
    card.removeEventListener('click', onFoodCardClick);
    card.addEventListener('click', onFoodCardClick);
  });

  const backButton = $id('backButton');
  if (backButton) { 
    backButton.removeEventListener('click', showMainGallery); 
    backButton.addEventListener('click', showMainGallery); 
  }
}

function onFoodCardClick() {
  const recipeName = this.getAttribute('data-recipe');
  if (!recipeName) return;
  if (recipes && recipes[recipeName]) {
    showRecipeDetailFromLocal(recipeName);
  } else {
    const humanName = recipeName.replace(/-/g,' ');
    getMealDetailsByName(humanName);
  }
}

function showMainGallery() { 
  showPage('galleryPage'); 
}

function initSearchFunctionality() {
  const searchByNameInput = $id('searchByName');
  const searchByNameBtn = $id('searchByNameBtn');
  const nameResults = $id('nameResults');
  const lettersGrid = $id('lettersGrid');
  const letterResults = $id('letterResults');
  const backButtonSearch = $id('backButtonSearch');

  if (lettersGrid) {
    lettersGrid.innerHTML = '';
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(letter => {
      const btn = document.createElement('button');
      btn.className = 'letter-btn';
      btn.textContent = letter;
      btn.addEventListener('click', () => searchByLetter(letter));
      lettersGrid.appendChild(btn);
    });
  }

  async function searchByLetter(letter) {
    const localResults = Object.entries(recipes || {}).filter(([k,r]) => (r.title||'').toUpperCase().startsWith(letter))
      .map(([k,r]) => ({ id: k, title: r.title, image: r.image }));
    if (localResults.length) { 
      displaySearchResults(localResults, letterResults, true); 
      showPage('searchPage'); 
      return; 
    }

    try {
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?f=${letter.toLowerCase()}`);
      const data = await res.json();
      const results = (data.meals||[]).map(m => ({ id: m.idMeal, title: m.strMeal, image: m.strMealThumb }));
      displaySearchResults(results, letterResults, false);
      showPage('searchPage');
    } catch (err) {
      letterResults.innerHTML = `<p class="text-center text-danger">Error searching by letter.</p>`;
      console.error(err);
    }
  }

  async function searchByName() {
    const term = (searchByNameInput && searchByNameInput.value.trim()) || '';
    if (!term) return;

    const localResults = Object.entries(recipes || {}).filter(([k,r]) => (r.title||'').toLowerCase().includes(term.toLowerCase()))
      .map(([k,r]) => ({ id: k, title: r.title, image: r.image }));
    if (localResults.length) { 
      displaySearchResults(localResults, nameResults, true); 
      showPage('searchPage'); 
      return; 
    }

    try {
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(term)}`);
      const data = await res.json();
      const results = (data.meals||[]).map(m => ({ id: m.idMeal, title: m.strMeal, image: m.strMealThumb }));
      displaySearchResults(results, nameResults, false);
      showPage('searchPage');
    } catch (err) {
      nameResults.innerHTML = `<p class="text-center text-danger">Error searching by name.</p>`;
      console.error(err);
    }
  }

  function displaySearchResults(results, container, isLocal) {
    container.innerHTML = '';
    if (!results || results.length === 0) { 
      container.innerHTML = '<p class="text-muted">No recipes found</p>'; 
      return; 
    }
    results.forEach(r => {
      const card = document.createElement('div');
      card.className = 'search-result-card';
      card.innerHTML = `
        <img src="${r.image || 'Images/1.jpg'}" alt="${r.title || ''}" class="search-result-img">
        <div class="search-result-name">${r.title || ''}</div>
      `;
      card.addEventListener('click', () => {
        if (isLocal && recipes[r.id]) showRecipeDetailFromLocal(r.id);
        else if (r.id && String(r.id).match(/^\d+$/)) getMealDetailsById(r.id);
        else getMealDetailsByName(r.title);
        showPage('recipeDetail');
      });
      container.appendChild(card);
    });
  }

  if (searchByNameBtn) searchByNameBtn.addEventListener('click', searchByName);
  if (searchByNameInput) searchByNameInput.addEventListener('keypress', (e)=>{ if (e.key==='Enter') searchByName(); });
  if (backButtonSearch) backButtonSearch.addEventListener('click', showMainGallery);
}

async function getAreas() {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = createSpinnerHTML();
  
  try {
    const res = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?a=list');
    const data = await res.json();
    cache.areas = data.meals || [];
    displayAreaCards(cache.areas);
  } catch (err) {
    categoriesGridRow.innerHTML = '<p class="text-center text-danger">Error loading areas.</p>';
    console.error(err);
  }
}

function displayAreaCards(areas) {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = '';
  
  if (!areas || areas.length === 0) {
    categoriesGridRow.innerHTML = '<p class="text-center text-muted">No areas available</p>';
    return;
  }
  
  areas.forEach(area => {
    const areaName = area.strArea || 'Unknown Area';
    const imageUrl = `https://source.unsplash.com/400x300/?${encodeURIComponent(areaName + ' food cuisine')}`;
    
    const col = document.createElement('div');
    col.className = 'col-xl-3 col-lg-4 col-md-6 col-sm-6 mb-4';
    
    col.innerHTML = `
      <div class="category-card position-relative" data-area="${areaName}" style="height: 280px; cursor: pointer; border-radius: 15px; overflow: hidden;">
        <img src="${imageUrl}" alt="${areaName}" class="category-image w-100 h-100" style="object-fit: cover;">
        <div class="category-overlay position-absolute bottom-0 start-0 w-100 text-white p-3" style="background: rgba(0,0,0,0.7);">
          <h3 class="category-name h4 mb-2">${areaName}</h3>
          <p class="category-description small mb-0">Recipes from ${areaName} cuisine</p>
        </div>
      </div>
    `;
    
    col.querySelector('.category-card').addEventListener('click', function(){
      const selectedArea = this.getAttribute('data-area');
      if (selectedArea) {
        getFilteredMeals('a', selectedArea);
        showPage('categoryRecipesPage');
      }
    });
    
    categoriesGridRow.appendChild(col);
  });
}

async function getCategories() {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = createSpinnerHTML();
  try {
    const res = await fetch('https://www.themealdb.com/api/json/v1/1/categories.php');
    const data = await res.json();
    cache.categories = data.categories || [];
    displayCategoriesCards(cache.categories);
  } catch (err) {
    categoriesGridRow.innerHTML = '<p class="text-center text-danger">Error loading categories.</p>';
    console.error(err);
  }
}

function displayCategoriesCards(categories) {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = '';
  categories.forEach(category => {
    const col = document.createElement('div');
    col.className = 'col-xl-3 col-lg-4 col-md-6 col-sm-6';
    col.innerHTML = `
      <div class="category-card" data-category="${category.strCategory}">
        <img src="${category.strCategoryThumb}" alt="${category.strCategory}" class="category-image">
        <div class="category-overlay">
          <h3 class="category-name">${category.strCategory}</h3>
          <p class="category-description">${(category.strCategoryDescription||'').substring(0,120)}...</p>
        </div>
      </div>
    `;
    col.querySelector('.category-card').addEventListener('click', function(){
      const cat = this.getAttribute('data-category');
      if (cat) getFilteredMeals('c', cat);
      showPage('categoryRecipesPage');
    });
    categoriesGridRow.appendChild(col);
  });
}

async function getIngredients() {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = createSpinnerHTML();
  try {
    const res = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?i=list');
    const data = await res.json();
    cache.ingredients = data.meals || [];
    displayIngredientsCards((cache.ingredients||[]).slice(0,60));
  } catch (err) {
    categoriesGridRow.innerHTML = '<p class="text-center text-danger">Error loading ingredients.</p>';
    console.error(err);
  }
}

function displayIngredientsCards(ings) {
  if (!categoriesGridRow) return;
  categoriesGridRow.innerHTML = '';
  ings.forEach(ing => {
    const name = ing.strIngredient;
    const localImg = `images/ingredients/${name}.jpg`;
    const apiImg = `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}.png`;
    const col = document.createElement('div');
    col.className = 'col-xl-3 col-lg-4 col-md-6 col-sm-6';
    col.innerHTML = `
      <div class="category-card" data-ingredient="${name}">
        <img src="${localImg}" alt="${name}" class="category-image" onerror="this.onerror=null; this.src='${apiImg}'">
        <div class="category-overlay">
          <h3 class="category-name">${name}</h3>
          <p class="category-description">${(ing.strDescription||'').substring(0,100)}...</p>
        </div>
      </div>
    `;
    col.querySelector('.category-card').addEventListener('click', function(){
      const ingName = this.getAttribute('data-ingredient');
      if (ingName) getFilteredMeals('i', ingName);
      showPage('categoryRecipesPage');
    });
    categoriesGridRow.appendChild(col);
  });
}

async function getFilteredMeals(filterType, value) {
  if (!categoryRecipesGrid) return;
  showPage('categoryRecipesPage');
  
  const pageTitle = $id('categoryRecipesTitle');
  if (pageTitle) {
    pageTitle.textContent = `${value} Recipes`;
  }
  
  categoryRecipesGrid.innerHTML = createSpinnerHTML();

  const key = `${filterType}:${value}`;
  if (cache.filteredMeals[key]) { 
    renderFilteredMeals(cache.filteredMeals[key]); 
    return; 
  }

  let url = '';
  if (filterType === 'c') url = `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(value)}`;
  else if (filterType === 'a') url = `https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(value)}`;
  else if (filterType === 'i') url = `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(value)}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const meals = data.meals || [];
    cache.filteredMeals[key] = meals;
    renderFilteredMeals(meals);
  } catch (err) {
    categoryRecipesGrid.innerHTML = '<p class="text-center text-danger">Error loading meals.</p>';
    console.error(err);
  }
}

function renderFilteredMeals(meals) {
  categoryRecipesGrid.innerHTML = '';
  if (!meals || meals.length === 0) { 
    categoryRecipesGrid.innerHTML = '<p class="text-center text-muted">No meals found for this filter.</p>'; 
    return; 
  }
  
  const max = Math.min(meals.length, 20);
  for (let i=0;i<max;i++){
    const meal = meals[i];
    const col = document.createElement('div');
    col.className = 'col-md-3 p-3';
    col.innerHTML = `
      <div class="category-recipe-card" data-meal-id="${meal.idMeal}">
        <img src="${meal.strMealThumb}" class="category-recipe-image" alt="${meal.strMeal}">
        <div class="category-recipe-overlay"><h4 class="category-recipe-name">${meal.strMeal}</h4></div>
      </div>
    `;
    col.querySelector('.category-recipe-card').addEventListener('click', function(){ 
      const id=this.getAttribute('data-meal-id'); 
      if(id) getMealDetailsById(id); 
      showPage('recipeDetail'); 
    });
    categoryRecipesGrid.appendChild(col);
  }
}

function initCategoryRecipesBack() { 
  const back = $id('backButtonFromCategoryRecipes'); 
  if (!back) return; 
  back.removeEventListener('click', onBackFromCategoryRecipes); 
  back.addEventListener('click', onBackFromCategoryRecipes); 
}

function onBackFromCategoryRecipes(){ 
  showPage('categoriesPage'); 
}

async function getMealDetailsById(mealId) {
  if (!recipeDetailPage) return;
  showPage('recipeDetail');
  if (cache.mealDetails[mealId]) { 
    displayFullDetailsFromAPI(cache.mealDetails[mealId]); 
    return; 
  }
  try {
    const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(mealId)}`);
    const data = await res.json();
    const meal = data.meals && data.meals[0];
    if (meal) { 
      cache.mealDetails[mealId] = meal; 
      displayFullDetailsFromAPI(meal); 
    }
    else showNoDetailsFound();
  } catch (err) {
    console.error(err); 
    alert('Error fetching meal details.');
  }
}

async function getMealDetailsByName(name) {
  if (!recipeDetailPage) return;
  showPage('recipeDetail');
  const local = Object.entries(recipes||{}).find(([k,r]) => (r.title||'').toLowerCase() === (name||'').toLowerCase());
  if (local) { 
    showRecipeDetailFromLocal(local[0]); 
    return; 
  }
  try {
    const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(name)}`);
    const data = await res.json();
    const meal = data.meals && data.meals[0];
    if (meal) { 
      cache.mealDetails[meal.idMeal] = meal; 
      displayFullDetailsFromAPI(meal); 
    }
    else showNoDetailsFound();
  } catch (err) {
    console.error(err); 
    alert('Error fetching meal details by name.');
  }
}

function showNoDetailsFound() {
  $id('recipeTitle').textContent = 'Details not found';
  $id('recipeImage').src = 'Images/1.jpg';
  $id('recipeArea').textContent = '-';
  $id('recipeCategory').textContent = '-';
  $id('ingredientsTable').innerHTML = '';
  $id('instructionsList').innerHTML = '';
  $id('recipeTags').innerHTML = '';
}

function displayFullDetailsFromAPI(meal) {
  $id('recipeTitle').textContent = meal.strMeal || '';
  $id('recipeImage').src = meal.strMealThumb || 'Images/1.jpg';
  $id('recipeArea').textContent = meal.strArea || '';
  $id('recipeCategory').textContent = meal.strCategory || '';

  const ingredientsTable = $id('ingredientsTable'); 
  ingredientsTable.innerHTML = '';
  for (let i=1;i<=20;i++){
    const ing = meal[`strIngredient${i}`]; 
    const measure = meal[`strMeasure${i}`];
    if (ing && ing.trim() !== '') {
      const tr = document.createElement('tr');
      const td = document.createElement('td'); 
      td.textContent = `${measure ? measure.trim() + ' ' : ''}${ing.trim()}`;
      tr.appendChild(td); 
      ingredientsTable.appendChild(tr);
    }
  }

  const instructionsList = $id('instructionsList'); 
  instructionsList.innerHTML = '';
  const instr = meal.strInstructions || ''; 
  const steps = instr.split(/\r?\n|\.\s+/).filter(s=>s.trim()!=='');
  steps.forEach(s=>{ 
    const d=document.createElement('div'); 
    d.className='instruction-step'; 
    d.textContent=s.trim(); 
    instructionsList.appendChild(d); 
  });

  const tagsContainer = $id('recipeTags'); 
  tagsContainer.innerHTML = '';
  if (meal.strTags) {
    meal.strTags.split(',').forEach(t=>{ 
      const sp=document.createElement('span'); 
      sp.className='tag'; 
      sp.textContent=t.trim(); 
      tagsContainer.appendChild(sp); 
    });
  } else {
    tagsContainer.innerHTML = '<span class="tag">N/A</span>';
  }
}

function showRecipeDetailFromLocal(key) {
  const recipe = recipes[key];
  if (!recipe) { 
    alert('Recipe not found locally'); 
    return; 
  }
  $id('recipeTitle').textContent = recipe.title || '';
  $id('recipeImage').src = recipe.image || 'Images/1.jpg';
  $id('recipeArea').textContent = recipe.area || '';
  $id('recipeCategory').textContent = recipe.category || '';

  const ingredientsTable = $id('ingredientsTable'); 
  ingredientsTable.innerHTML='';
  if (Array.isArray(recipe.ingredients)) {
    recipe.ingredients.forEach(row => {
      const tr=document.createElement('tr');
      if (Array.isArray(row)) {
        row.forEach(cell=>{ 
          const td=document.createElement('td'); 
          td.textContent=cell||''; 
          tr.appendChild(td); 
        });
      } else { 
        const td=document.createElement('td'); 
        td.textContent=row||''; 
        tr.appendChild(td); 
      }
      ingredientsTable.appendChild(tr);
    });
  }

  const instructionsList = $id('instructionsList'); 
  instructionsList.innerHTML='';
  (recipe.instructions||[]).forEach(inst=>{ 
    const d=document.createElement('div'); 
    d.className='instruction-step'; 
    d.textContent=inst; 
    instructionsList.appendChild(d); 
  });

  const tagsContainer = $id('recipeTags'); 
  tagsContainer.innerHTML='';
  (recipe.tags||[]).forEach(t=>{ 
    const sp=document.createElement('span'); 
    sp.className='tag'; 
    sp.textContent=t; 
    tagsContainer.appendChild(sp); 
  });

  showPage('recipeDetail');
}

function initCategoriesInteractions() {
  document.querySelectorAll('.category-card[data-category]').forEach(card => {
    card.addEventListener('click', function(){ 
      const c=this.getAttribute('data-category'); 
      if (c) getFilteredMeals('c', c); 
      showPage('categoryRecipesPage'); 
    });
  });
}

function initContactPage() {
  const back = $id('backButtonContact'); 
  if (back) { 
    back.removeEventListener('click', onBackFromContact); 
    back.addEventListener('click', onBackFromContact); 
  }
  const contactForm = $id('contactForm');
  if (contactForm) { 
    initFormValidation(); 
    contactForm.addEventListener('submit', function(e){ 
      e.preventDefault(); 
      if (validateForm()){ 
        alert('Form submitted successfully!'); 
        contactForm.reset(); 
        resetValidation(); 
      } 
    }); 
  }
}

function onBackFromContact(){ 
  showPage('galleryPage'); 
}

function initFormValidation(){ 
  document.querySelectorAll('.form-input').forEach(input=>{ 
    input.removeEventListener('input', onFormInput); 
    input.addEventListener('input', onFormInput); 
    input.removeEventListener('blur', onFormBlur); 
    input.addEventListener('blur', onFormBlur); 
    input.addEventListener('focus', ()=>input.classList.remove('error')); 
  }); 
}

function onFormInput(e){ 
  validateFieldWithMessage(e.target); 
} 

function onFormBlur(e){ 
  validateFieldWithMessage(e.target); 
}

function validateFieldWithMessage(field){ 
  const value = (field.value||'').trim(); 
  const err = $id(field.id+'Error'); 
  field.classList.remove('error','valid'); 
  let ok=false, showErr=false; 
  
  switch(field.id){ 
    case 'userName': 
      ok=validateName(value); 
      showErr=value!=='' && !ok; 
      break; 
    case 'userEmail': 
      ok=validateEmail(value); 
      showErr=value!=='' && !ok; 
      break; 
    case 'userPhone': 
      ok=validatePhone(value); 
      showErr=value!=='' && !ok; 
      break; 
    case 'userAge': 
      ok=validateAge(value); 
      showErr=value!=='' && !ok; 
      break; 
    case 'userPassword': 
      ok=validatePassword(value); 
      showErr=value!=='' && !ok; 
      break; 
    case 'userRepassword': 
      const pw = $id('userPassword').value; 
      ok=validateRepassword(value,pw); 
      showErr=value!=='' && !ok; 
      break; 
    default: 
      ok=true; 
  }
  
  if (showErr){ 
    field.classList.add('error'); 
    if (err) err.style.display='block'; 
  } else { 
    if (err) err.style.display='none'; 
    if (value!=='' && ok) field.classList.add('valid'); 
  } 
}

function validateName(n){ 
  return /^[a-zA-Z\u0600-\u06FF\s]+$/.test(n); 
}

function validateEmail(e){ 
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); 
}

function validatePhone(p){ 
  return /^[\+]?[0-9\s\-\(\)]{10,}$/.test(p); 
}

function validateAge(a){ 
  const an=parseInt(a); 
  return !isNaN(an) && an>=1 && an<=120; 
}

function validatePassword(p){ 
  return /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(p); 
}

function validateRepassword(r,p){ 
  return r===p; 
}

function validateForm(){ 
  const fields=['userName','userEmail','userPhone','userAge','userPassword','userRepassword']; 
  let ok=true; 
  fields.forEach(fid=>{ 
    const f=$id(fid); 
    const val=f?f.value.trim():''; 
    let v=true; 
    switch(fid){ 
      case 'userName': 
        v=validateName(val); 
        break; 
      case 'userEmail': 
        v=validateEmail(val); 
        break; 
      case 'userPhone': 
        v=validatePhone(val); 
        break; 
      case 'userAge': 
        v=validateAge(val); 
        break; 
      case 'userPassword': 
        v=validatePassword(val); 
        break; 
      case 'userRepassword': 
        v=validateRepassword(val,$id('userPassword').value); 
        break; 
      default: 
        v=true; 
    } 
    if (!v || val===''){ 
      ok=false; 
      if (f) f.classList.add('error'); 
      const er=$id(fid+'Error'); 
      if (er){ 
        if (val==='') er.textContent='This field is required'; 
        er.style.display='block'; 
      } 
    } 
  }); 
  return ok; 
}

function resetValidation(){ 
  document.querySelectorAll('.form-input').forEach(i=>i.classList.remove('error','valid')); 
  document.querySelectorAll('.error-message').forEach(e=>e.style.display='none'); 
}

